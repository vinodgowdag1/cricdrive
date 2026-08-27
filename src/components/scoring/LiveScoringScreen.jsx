import React, { useState } from 'react';
import { ArrowLeft, RotateCcw, AlertOctagon, PauseCircle, XCircle, Flag, Zap, Trophy, UserCheck, Edit3, ArrowRightLeft, Activity } from 'lucide-react';
import { processBallDelivery, declareInnings, WICKET_TYPES, getPlayerName, formatBallText } from '../../services/scoringEngine';
import { UmpireControlPanel } from '../umpire/UmpireControlPanel';

// Helper function to rebuild full ball-by-ball history stack for sequential multi-ball undoing
const rebuildMatchHistoryStack = (matchObj) => {
  if (!matchObj || !matchObj.innings) return [];

  const allBallPayloads = [];
  matchObj.innings.forEach((inn, innIdx) => {
    inn.overs?.forEach((ov) => {
      ov.balls?.forEach((b) => {
        allBallPayloads.push({
          inningsIndex: innIdx + 1,
          payload: {
            runsScored: b.runsScored,
            extraType: b.extraType,
            extraRuns: b.extraRuns,
            isWicket: b.isWicket,
            wicketType: b.wicketType,
            dismissedPlayerId: b.dismissedPlayerId,
            fielderName: b.fielderName,
            newBatterId: b.newBatterId || null
          }
        });
      });
    });
  });

  if (allBallPayloads.length === 0) return [];

  const snapshots = [];
  const clean = JSON.parse(JSON.stringify(matchObj));

  // Reset innings to 0 balls state
  clean.innings.forEach((inn) => {
    inn.totalRuns = 0;
    inn.totalWickets = 0;
    inn.oversBowled = 0;
    inn.overs = [];
    inn.battingCard = [];
    inn.bowlingCard = [];
    inn.fallOfWickets = [];
    inn.extras = { wides: 0, noballs: 0, byes: 0, legbyes: 0, penalty: 0 };
    inn.isCompleted = false;
  });
  clean.currentInningsIndex = 1;
  clean.status = 'live';
  clean.result = null;

  let runnerMatch = clean;
  allBallPayloads.forEach((item) => {
    snapshots.push(JSON.stringify(runnerMatch));
    runnerMatch = processBallDelivery(runnerMatch, item.payload);
  });

  return snapshots;
};

export const LiveScoringScreen = ({ match: initialMatch, onUpdateMatch, onFinishMatch, onExitToDashboard }) => {
  const [match, setMatch] = useState(initialMatch);

  // Initialize history stack with full pre-built historical snapshots for sequential multi-ball undoing
  const [matchHistoryStack, setMatchHistoryStack] = useState(() => rebuildMatchHistoryStack(initialMatch));

  // Modal States
  const [showExtrasModal, setShowExtrasModal] = useState(false);
  const [selectedExtraType, setSelectedExtraType] = useState('wide'); // 'wide'|'noball'|'bye'|'legbye'
  const [extraSubRuns, setExtraSubRuns] = useState(0);

  const [showWicketModal, setShowWicketModal] = useState(false);
  const [wicketType, setWicketType] = useState('caught');
  const [runOutRuns, setRunOutRuns] = useState(0); // 0, 1, 2, 3, 4 runs before run out
  const [fielderName, setFielderName] = useState('');
  const [dismissedBatterId, setDismissedBatterId] = useState('');
  const [nextBatterId, setNextBatterId] = useState('');

  const [showBowlerModal, setShowBowlerModal] = useState(false);
  const [selectedNewBowlerId, setSelectedNewBowlerId] = useState('');

  // Pre-First-Ball & Mid-Innings Bowler Change Modal States
  const [showPreBallBattersModal, setShowPreBallBattersModal] = useState(false);
  const [showPreBallBowlerModal, setShowPreBallBowlerModal] = useState(false);
  const [showEmergencyBowlerModal, setShowEmergencyBowlerModal] = useState(false);
  const [selectedEmergencyBowlerId, setSelectedEmergencyBowlerId] = useState('');

  const [tempStrikerId, setTempStrikerId] = useState('');
  const [tempNonStrikerId, setTempNonStrikerId] = useState('');
  const [tempBowlerId, setTempBowlerId] = useState('');

  // Confirmation & Innings Break Modals
  const [showDeclareModal, setShowDeclareModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);

  // 2nd Innings Setup State
  const innIdx = Math.max(1, match.currentInningsIndex || 1);
  const inn1 = match.innings?.[0];
  const inn2 = match.innings?.[1];
  const currentInn = match.innings?.[innIdx - 1] || match.innings?.[0];
  const isSecondInnings = innIdx === 2;
  const isMatchCompleted = match.status === 'completed';

  // Check if 1st ball has NOT been bowled yet in current innings
  const totalBallsBowledInInnings = currentInn?.overs?.reduce(
    (sum, o) => sum + (o.balls?.length || 0),
    0
  ) || 0;
  const isPreFirstBall = totalBallsBowledInInnings === 0;

  // Check if 0 legal balls bowled in CURRENT over
  const currentOverObj = currentInn?.overs?.[currentInn?.overs?.length - 1];
  const currentOverBallsCount = currentOverObj?.balls?.length || 0;
  const isOverPreFirstBall = currentOverBallsCount === 0;

  // Check if 2nd Innings setup modal needs to be shown
  const needsSecondInningsSetup = isSecondInnings && !isMatchCompleted && (!inn2?.strikerId || !inn2?.currentBowlerId);

  const [secondInnStrikerId, setSecondInnStrikerId] = useState('');
  const [secondInnNonStrikerId, setSecondInnNonStrikerId] = useState('');
  const [secondInnBowlerId, setSecondInnBowlerId] = useState('');

  // Active players info
  const strikerName = getPlayerName(match, currentInn?.strikerId);
  const nonStrikerName = getPlayerName(match, currentInn?.nonStrikerId);
  const bowlerName = getPlayerName(match, currentInn?.currentBowlerId);

  const strikerCard = currentInn?.battingCard?.find(
    (b) => String(b.playerId) === String(currentInn?.strikerId) || String(b.id) === String(currentInn?.strikerId) || b.name === strikerName
  );
  const nonStrikerCard = currentInn?.battingCard?.find(
    (b) => String(b.playerId) === String(currentInn?.nonStrikerId) || String(b.id) === String(currentInn?.nonStrikerId) || b.name === nonStrikerName
  );
  const bowlerCard = currentInn?.bowlingCard?.find(
    (b) => String(b.playerId) === String(currentInn?.currentBowlerId) || String(b.id) === String(currentInn?.currentBowlerId) || b.name === bowlerName
  );

  // Teams info
  const battingTeamRaw = currentInn?.battingTeam === match.teamA.name ? match.teamA : match.teamB;
  const bowlingTeamRaw = currentInn?.battingTeam === match.teamA.name ? match.teamB : match.teamA;

  const battingTeamObj = {
    ...battingTeamRaw,
    playingXI: battingTeamRaw?.playingXI || battingTeamRaw?.players || []
  };
  const bowlingTeamObj = {
    ...bowlingTeamRaw,
    playingXI: bowlingTeamRaw?.playingXI || bowlingTeamRaw?.players || []
  };

  // Compute available un-dismissed & retired hurt batters for next batter selection
  const getAvailableNextBatters = (targetDismissed) => {
    if (!currentInn || !battingTeamObj?.playingXI) return [];

    const permanentlyOutIds = currentInn.battingCard
      ?.filter((b) => b.howOut && b.howOut !== 'Not Out' && b.howOut !== 'retired hurt')
      ?.map((b) => String(b.playerId || b.id)) || [];

    const fowNames = currentInn.fallOfWickets?.map((f) => f.batterOut) || [];
    const activeIds = [currentInn.strikerId, currentInn.nonStrikerId].filter(Boolean).map(String);
    const targetId = String(targetDismissed || dismissedBatterId || currentInn.strikerId);

    return battingTeamObj.playingXI.filter((p) => {
      const pId = String(p.playerId || p.id);
      const isPermanentlyOutById = permanentlyOutIds.includes(pId);
      const isPermanentlyOutByName = fowNames.includes(p.name);
      const isActiveInMiddle = activeIds.includes(pId);
      const isBeingDismissedNow = pId === targetId;

      return !isPermanentlyOutById && !isPermanentlyOutByName && !isActiveInMiddle && !isBeingDismissedNow;
    });
  };

  const availableNextBatters = getAvailableNextBatters(dismissedBatterId || currentInn?.strikerId);

  // Strict Bowler Exclusion Logic
  const completedOversList = currentInn?.overs?.filter(
    (o) => o.balls?.filter((b) => b.isLegalDelivery).length >= 6
  ) || [];

  const lastCompletedOverBowlerId = completedOversList.length > 0
    ? String(completedOversList[completedOversList.length - 1].bowlerId)
    : null;

  const currentInjuredBowlerId = currentInn?.currentBowlerId ? String(currentInn.currentBowlerId) : null;

  const availableEmergencyBowlers = bowlingTeamObj?.playingXI?.filter((p) => {
    const pId = String(p.playerId || p.id);
    const isLastCompletedBowler = lastCompletedOverBowlerId && lastCompletedOverBowlerId === pId;
    const isInjured = currentInjuredBowlerId && currentInjuredBowlerId === pId;
    return !isLastCompletedBowler && !isInjured;
  }) || [];

  const availableEndOverBowlers = bowlingTeamObj?.playingXI?.filter((p) => {
    const pId = String(p.playerId || p.id);
    const isLastCompletedBowler = lastCompletedOverBowlerId && lastCompletedOverBowlerId === pId;
    const isCurrentActiveBowler = currentInjuredBowlerId && currentInjuredBowlerId === pId;
    return !isLastCompletedBowler && !isCurrentActiveBowler;
  }) || [];

  // Available wicket types considering Free Hit rule
  const isFreeHit = currentInn?.isFreeHit || false;
  const availableWicketTypes = isFreeHit
    ? WICKET_TYPES.filter((w) => w.validOnFreeHit)
    : WICKET_TYPES;

  // Open Wicket Modal with preset defaults
  const handleOpenWicketModal = () => {
    const initialDismissed = currentInn?.strikerId || '';
    setDismissedBatterId(initialDismissed);
    setWicketType(isFreeHit ? 'run_out' : 'caught');
    setRunOutRuns(0);
    setFielderName('');

    const avail = getAvailableNextBatters(initialDismissed);
    setNextBatterId(avail.length > 0 ? (avail[0].playerId || avail[0].id) : '');
    setShowWicketModal(true);
  };

  // Open Pre-Ball 1 Change Batters Modal
  const handleOpenPreBallBattersModal = () => {
    setTempStrikerId(currentInn?.strikerId || '');
    setTempNonStrikerId(currentInn?.nonStrikerId || '');
    setShowPreBallBattersModal(true);
  };

  // Open Pre-Ball 1 Change Bowler Modal
  const handleOpenPreBallBowlerModal = () => {
    setTempBowlerId(currentInn?.currentBowlerId || '');
    setShowPreBallBowlerModal(true);
  };

  // Open Emergency Bowler Change Modal (Injury Mid-Over)
  const handleOpenEmergencyBowlerModal = () => {
    setSelectedEmergencyBowlerId('');
    setShowEmergencyBowlerModal(true);
  };

  // Save Emergency Bowler Change
  const handleSaveEmergencyBowlerChange = () => {
    if (!selectedEmergencyBowlerId) return;
    const updated = JSON.parse(JSON.stringify(match));
    const inn = updated.innings[updated.currentInningsIndex - 1];
    inn.currentBowlerId = selectedEmergencyBowlerId;

    if (!inn.bowlingCard.some((b) => b.playerId === selectedEmergencyBowlerId)) {
      inn.bowlingCard.push({
        playerId: selectedEmergencyBowlerId,
        id: selectedEmergencyBowlerId,
        name: getPlayerName(updated, selectedEmergencyBowlerId),
        overs: 0,
        maidens: 0,
        runs: 0,
        wickets: 0,
        economy: 0
      });
    }

    setMatch(updated);
    onUpdateMatch(updated);
    setShowEmergencyBowlerModal(false);
  };

  // Quick Swap Striker & Non-Striker before 1st ball
  const handleSwapOpeners = () => {
    const updated = JSON.parse(JSON.stringify(match));
    const inn = updated.innings[updated.currentInningsIndex - 1];
    const temp = inn.strikerId;
    inn.strikerId = inn.nonStrikerId;
    inn.nonStrikerId = temp;
    setMatch(updated);
    onUpdateMatch(updated);
  };

  // Save Pre-Ball 1 Change Batters
  const handleSavePreBallBatters = () => {
    if (!tempStrikerId || !tempNonStrikerId || tempStrikerId === tempNonStrikerId) {
      alert('Please select two distinct players for Striker and Non-Striker.');
      return;
    }
    const updated = JSON.parse(JSON.stringify(match));
    const inn = updated.innings[updated.currentInningsIndex - 1];
    inn.strikerId = tempStrikerId;
    inn.nonStrikerId = tempNonStrikerId;

    if (!inn.battingCard.some((b) => b.playerId === tempStrikerId)) {
      inn.battingCard.push({
        playerId: tempStrikerId,
        id: tempStrikerId,
        name: getPlayerName(updated, tempStrikerId),
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        sr: 0,
        howOut: 'Not Out'
      });
    }
    if (!inn.battingCard.some((b) => b.playerId === tempNonStrikerId)) {
      inn.battingCard.push({
        playerId: tempNonStrikerId,
        id: tempNonStrikerId,
        name: getPlayerName(updated, tempNonStrikerId),
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        sr: 0,
        howOut: 'Not Out'
      });
    }

    setMatch(updated);
    onUpdateMatch(updated);
    setShowPreBallBattersModal(false);
  };

  // Save Pre-Ball 1 Change Bowler
  const handleSavePreBallBowler = () => {
    if (!tempBowlerId) return;
    const updated = JSON.parse(JSON.stringify(match));
    const inn = updated.innings[updated.currentInningsIndex - 1];
    inn.currentBowlerId = tempBowlerId;

    if (!inn.bowlingCard.some((b) => b.playerId === tempBowlerId)) {
      inn.bowlingCard.push({
        playerId: tempBowlerId,
        id: tempBowlerId,
        name: getPlayerName(updated, tempBowlerId),
        overs: 0,
        maidens: 0,
        runs: 0,
        wickets: 0,
        economy: 0
      });
    }

    setMatch(updated);
    onUpdateMatch(updated);
    setShowPreBallBowlerModal(false);
  };

  // Core function to deliver ball
  const handleBallScored = (ballPayload) => {
    setMatchHistoryStack((prev) => [...prev, JSON.stringify(match)]);

    const updatedMatch = processBallDelivery(match, ballPayload);
    setMatch(updatedMatch);
    onUpdateMatch(updatedMatch);

    const updatedInn = updatedMatch.innings[updatedMatch.currentInningsIndex - 1];
    if (updatedInn?.needsBowlerChange && !updatedInn.isCompleted && updatedMatch.status === 'live') {
      setShowBowlerModal(true);
    }
  };

  // Quick Run Tap (0, 1, 2, 3, 4, 6)
  const handleQuickRun = (runs) => {
    handleBallScored({
      runsScored: runs,
      extraType: null,
      extraRuns: 0,
      isWicket: false
    });
  };

  // Reverse Last Ball Decision / Multi-Ball Sequential Undo
  const handleReverseDecision = () => {
    if (matchHistoryStack.length === 0) return;
    const previousStateRaw = matchHistoryStack[matchHistoryStack.length - 1];
    const previousMatch = JSON.parse(previousStateRaw);

    setMatchHistoryStack((prev) => prev.slice(0, -1));
    setMatch(previousMatch);
    onUpdateMatch(previousMatch);
  };

  // Declare Innings Handler
  const handleConfirmDeclare = () => {
    setMatchHistoryStack((prev) => [...prev, JSON.stringify(match)]);
    const declaredMatch = declareInnings(match);
    setMatch(declaredMatch);
    onUpdateMatch(declaredMatch);
    setShowDeclareModal(false);
  };

  // Hold / Pause Match Handler
  const handleHoldMatch = () => {
    const pausedMatch = { ...match, status: 'live' };
    saveMatchAndExit(pausedMatch);
  };

  // Cancel / Abandon Match Handler
  const handleConfirmCancelMatch = () => {
    const cancelledMatch = {
      ...match,
      status: 'abandoned',
      result: { winner: 'Abandoned', margin: 'Match Cancelled by Scorer' }
    };
    saveMatchAndExit(cancelledMatch);
  };

  const saveMatchAndExit = (updatedMatch) => {
    setMatch(updatedMatch);
    onUpdateMatch(updatedMatch);
    onFinishMatch();
  };

  // Extras Submit
  const handleConfirmExtra = () => {
    handleBallScored({
      runsScored: selectedExtraType === 'noball' ? extraSubRuns : 0,
      extraType: selectedExtraType,
      extraRuns: extraSubRuns,
      isWicket: false
    });
    setShowExtrasModal(false);
    setExtraSubRuns(0);
  };

  // Wicket Submit
  const handleConfirmWicket = () => {
    const targetDismissedId = dismissedBatterId || currentInn?.strikerId;
    const runsBeforeOut = wicketType === 'run_out' ? Number(runOutRuns || 0) : 0;

    handleBallScored({
      runsScored: runsBeforeOut,
      extraType: null,
      isWicket: true,
      wicketType,
      dismissedPlayerId: targetDismissedId,
      fielderName: isFreeHit ? '' : fielderName,
      newBatterId: nextBatterId || null
    });

    setShowWicketModal(false);
    setFielderName('');
    setNextBatterId('');
    setRunOutRuns(0);
  };

  // Bowler Change Submit
  const handleConfirmBowlerChange = () => {
    if (!selectedNewBowlerId) return;
    const updated = JSON.parse(JSON.stringify(match));
    const inn = updated.innings[updated.currentInningsIndex - 1];
    inn.currentBowlerId = selectedNewBowlerId;
    inn.needsBowlerChange = false;
    setMatch(updated);
    onUpdateMatch(updated);
    setShowBowlerModal(false);
  };

  // Confirm 2nd Innings Openers & Bowler Setup
  const handleStartSecondInnings = () => {
    if (!secondInnStrikerId || !secondInnNonStrikerId || !secondInnBowlerId) {
      alert('Please select Striker, Non-Striker, and Opening Bowler to start 2nd Innings');
      return;
    }

    const updated = JSON.parse(JSON.stringify(match));
    const inn2Obj = updated.innings[1];
    inn2Obj.strikerId = secondInnStrikerId;
    inn2Obj.nonStrikerId = secondInnNonStrikerId;
    inn2Obj.currentBowlerId = secondInnBowlerId;

    if (!inn2Obj.battingCard.some(b => b.playerId === secondInnStrikerId)) {
      inn2Obj.battingCard.push({
        playerId: secondInnStrikerId,
        name: getPlayerName(updated, secondInnStrikerId),
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        sr: 0,
        howOut: 'Not Out'
      });
    }
    if (!inn2Obj.battingCard.some(b => b.playerId === secondInnNonStrikerId)) {
      inn2Obj.battingCard.push({
        playerId: secondInnNonStrikerId,
        name: getPlayerName(updated, secondInnNonStrikerId),
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        sr: 0,
        howOut: 'Not Out'
      });
    }
    if (!inn2Obj.bowlingCard.some(b => b.playerId === secondInnBowlerId)) {
      inn2Obj.bowlingCard.push({
        playerId: secondInnBowlerId,
        name: getPlayerName(updated, secondInnBowlerId),
        overs: 0,
        maidens: 0,
        runs: 0,
        wickets: 0,
        economy: 0
      });
    }

    setMatch(updated);
    onUpdateMatch(updated);
  };

  // Declare Innings Submit
  const handleConfirmDeclareInnings = () => {
    setShowDeclareModal(false);
    const updated = declareInnings(match);
    setMatch(updated);
    onUpdateMatch(updated);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-16">
      {/* Pre-First-Ball Banner Notification */}
      {isPreFirstBall && (
        <div className="py-2 px-4 rounded-2xl bg-yellow-400/20 border border-yellow-400/50 text-yellow-300 text-xs font-semibold flex items-center justify-between shadow-lg">
          <span className="flex items-center space-x-2">
            <Zap className="w-4 h-4 text-yellow-400" />
            <span>First ball not bowled yet. You can change opening batters or opening bowler anytime!</span>
          </span>
          <div className="flex space-x-2">
            <button
              onClick={handleSwapOpeners}
              className="px-2.5 py-1 rounded-lg bg-yellow-400 text-emerald-950 font-bold text-[11px] hover:bg-yellow-300 flex items-center space-x-1 cursor-pointer"
            >
              <ArrowRightLeft className="w-3 h-3" />
              <span>Swap Ends</span>
            </button>
          </div>
        </div>
      )}

      {/* Top Bar Navigation & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 glass-panel p-3.5 rounded-2xl border border-yellow-500/30">
        <button
          onClick={onFinishMatch}
          className="px-3 py-1.5 rounded-lg bg-emerald-900/60 text-emerald-300 hover:text-white flex items-center space-x-1 text-xs font-bold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Exit Scorecard</span>
        </button>

        {/* Match Action Buttons: Hold, Cancel, Declare */}
        <div className="flex items-center space-x-2">
          <button
            onClick={handleHoldMatch}
            className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30 text-xs font-bold flex items-center space-x-1 cursor-pointer"
            title="Keep Match on Hold / Pause"
          >
            <PauseCircle className="w-3.5 h-3.5" />
            <span>Hold Match</span>
          </button>

          <button
            onClick={() => setShowDeclareModal(true)}
            className="px-2.5 py-1.5 rounded-lg bg-yellow-400/20 text-yellow-400 border border-yellow-400/40 hover:bg-yellow-400 hover:text-emerald-950 text-xs font-bold flex items-center space-x-1 cursor-pointer"
            title="Declare Innings"
          >
            <Flag className="w-3.5 h-3.5" />
            <span>Declare</span>
          </button>

          <button
            onClick={() => setShowCancelModal(true)}
            className="px-2.5 py-1.5 rounded-lg bg-red-950/80 text-red-300 border border-red-500/40 hover:bg-red-900 text-xs font-bold flex items-center space-x-1 cursor-pointer"
            title="Cancel / Abandon Match"
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Cancel</span>
          </button>

          <button
            onClick={handleReverseDecision}
            disabled={matchHistoryStack.length === 0}
            className="px-3 py-1.5 rounded-lg bg-yellow-400 text-emerald-950 hover:bg-yellow-300 disabled:opacity-30 disabled:cursor-not-allowed transition-all text-xs font-extrabold flex items-center space-x-1 cursor-pointer shadow"
            title={`Reverse Last Ball (${matchHistoryStack.length} balls reversible)`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reverse Decision ({matchHistoryStack.length})</span>
          </button>
        </div>
      </div>

      {/* Main Scoreboard Display Banner */}
      <div className="glass-panel p-6 rounded-3xl border border-yellow-500/40 relative overflow-hidden text-center shadow-2xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-yellow-500/10 rounded-full blur-3xl pointer-events-none" />

        {isFreeHit && (
          <div className="mb-3 py-1.5 px-4 rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-emerald-950 font-extrabold text-xs tracking-wider uppercase inline-flex items-center space-x-1.5 shadow-lg animate-pulse">
            <Zap className="w-4 h-4 fill-current" />
            <span>⚡ FREE HIT ACTIVE (Dismissal Restricted to Run Out Only)</span>
          </div>
        )}

        <div className="text-xs text-yellow-400 font-bold tracking-widest uppercase mb-1">
          {currentInn?.battingTeam} Innings ({match.currentInningsIndex === 1 ? '1st' : '2nd'})
        </div>

        <div className="text-6xl sm:text-7xl font-extrabold text-white font-heading tracking-tight drop-shadow-md">
          {currentInn?.totalRuns}
          <span className="text-yellow-400">/{currentInn?.totalWickets}</span>
        </div>

        <div className="text-sm font-semibold text-emerald-300 mt-1">
          Overs: <span className="text-white font-bold">{currentInn?.oversBowled}</span> / {match.totalOvers}
          <span className="mx-2">•</span>
          CRR:{' '}
          <span className="text-white font-bold">
            {currentInn?.oversBowled > 0
              ? (currentInn.totalRuns / (Math.floor(currentInn.oversBowled) + (currentInn.oversBowled % 1) * 1.666)).toFixed(2)
              : '0.00'}
          </span>
        </div>

        {isSecondInnings && currentInn?.target && (
          <div className="mt-3 inline-block px-4 py-1.5 rounded-full bg-yellow-400/20 border border-yellow-400/50 text-yellow-300 font-semibold text-xs">
            Target: <span className="font-bold text-white">{currentInn.target}</span> • Need{' '}
            <span className="font-bold text-yellow-400">{Math.max(0, currentInn.target - currentInn.totalRuns)}</span> runs from{' '}
            <span className="font-bold text-white">
              {match.totalOvers * 6 - Math.floor(currentInn.oversBowled) * 6 - Math.round((currentInn.oversBowled % 1) * 10)}
            </span>{' '}
            balls
          </div>
        )}
      </div>

      {/* Current Batters & Bowler Card */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Batters Box */}
        <div className="glass-card p-4 rounded-2xl border border-emerald-700/60 space-y-3">
          <div className="text-xs font-bold text-yellow-400 uppercase tracking-wider border-b border-emerald-800 pb-1.5 flex justify-between items-center">
            <span>Batting</span>
            <div className="flex items-center space-x-2">
              {isPreFirstBall && (
                <>
                  <button
                    onClick={handleSwapOpeners}
                    className="text-[10px] text-yellow-300 hover:text-yellow-200 font-bold underline flex items-center space-x-0.5 cursor-pointer"
                  >
                    <ArrowRightLeft className="w-3 h-3" />
                    <span>Swap Ends</span>
                  </button>
                  <button
                    onClick={handleOpenPreBallBattersModal}
                    className="text-[10px] text-yellow-400 hover:text-white font-bold underline flex items-center space-x-0.5 cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>Change Openers</span>
                  </button>
                </>
              )}
              <span>R (B) • 4s/6s • SR</span>
            </div>
          </div>

          {/* Striker */}
          <div className="flex justify-between items-center bg-yellow-400/10 p-2.5 rounded-xl border border-yellow-400/30">
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-yellow-400 animate-ping" />
              <span className="font-bold text-white text-sm">{strikerName} *</span>
            </div>
            <div className="text-right text-xs font-mono font-bold text-yellow-400">
              {strikerCard?.runs || 0} ({strikerCard?.balls || 0}) • {strikerCard?.fours || 0}/{strikerCard?.sixes || 0} • {strikerCard?.sr || 0}
            </div>
          </div>

          {/* Non-Striker */}
          <div className="flex justify-between items-center p-2.5 rounded-xl bg-emerald-950/60 border border-emerald-800">
            <span className="font-medium text-emerald-200 text-sm">{nonStrikerName}</span>
            <div className="text-right text-xs font-mono text-emerald-300">
              {nonStrikerCard?.runs || 0} ({nonStrikerCard?.balls || 0}) • {nonStrikerCard?.fours || 0}/{nonStrikerCard?.sixes || 0} • {nonStrikerCard?.sr || 0}
            </div>
          </div>
        </div>

        {/* Bowler Box */}
        <div className="glass-card p-4 rounded-2xl border border-emerald-700/60 space-y-3">
          <div className="text-xs font-bold text-yellow-400 uppercase tracking-wider border-b border-emerald-800 pb-1.5 flex justify-between items-center">
            <span>Current Bowler</span>
            <div className="flex items-center space-x-2">
              {isOverPreFirstBall ? (
                <button
                  onClick={handleOpenPreBallBowlerModal}
                  className="text-[10px] text-yellow-400 hover:text-white font-bold underline flex items-center space-x-0.5 cursor-pointer"
                  title="Change bowler before 1st ball of over"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>Change Bowler</span>
                </button>
              ) : (
                <button
                  onClick={handleOpenEmergencyBowlerModal}
                  className="text-[10px] text-amber-300 hover:text-amber-100 font-bold underline flex items-center space-x-0.5 cursor-pointer"
                  title="Emergency bowler change in case of injury mid-over (strictly excludes previous over bowler)"
                >
                  <Activity className="w-3 h-3 text-amber-400" />
                  <span>Injury Bowler Change</span>
                </button>
              )}
              <span>O - M - R - W • Econ</span>
            </div>
          </div>

          <div className="flex justify-between items-center p-3 rounded-xl bg-emerald-950/80 border border-emerald-700">
            <span className="font-bold text-white text-sm">🔴 {bowlerName}</span>
            <div className="text-right text-xs font-mono font-bold text-emerald-300">
              {bowlerCard?.overs || 0} - {bowlerCard?.maidens || 0} - {bowlerCard?.runs || 0} -{' '}
              <span className="text-yellow-400 font-extrabold">{bowlerCard?.wickets || 0}</span> • {bowlerCard?.economy || 0}
            </div>
          </div>

          {/* Recent Ball Timeline */}
          <div className="pt-1">
            <span className="text-[10px] text-emerald-400 block mb-1">This Over:</span>
            <div className="flex items-center space-x-1.5 overflow-x-auto pb-1">
              {currentInn?.overs?.[currentInn.overs.length - 1]?.balls?.map((b, idx) => (
                <span
                  key={idx}
                  className={`px-2 py-0.5 min-w-[28px] h-7 rounded-full text-xs font-extrabold flex items-center justify-center border shadow-sm ${
                    b.isWicket
                      ? 'bg-red-600 text-white border-red-400'
                      : b.extraType === 'wide' || b.extraType === 'noball'
                      ? 'bg-yellow-400 text-emerald-950 border-yellow-300'
                      : b.extraType === 'bye' || b.extraType === 'legbye'
                      ? 'bg-amber-500 text-emerald-950 border-amber-300 font-extrabold'
                      : b.runsScored === 4 || b.runsScored === 6
                      ? 'bg-emerald-600 text-yellow-300 border-yellow-400'
                      : 'bg-emerald-950 text-white border-emerald-700'
                  }`}
                >
                  {formatBallText(b)}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Scoring Controls Desk */}
      <div className="glass-panel p-5 rounded-3xl border border-yellow-500/30 space-y-4 shadow-2xl">
        <div className="flex justify-between items-center border-b border-emerald-800 pb-2">
          <span className="text-xs font-bold text-yellow-400 font-heading uppercase tracking-wider">
            Scorer Quick Actions
          </span>

          <button
            onClick={handleReverseDecision}
            disabled={matchHistoryStack.length === 0}
            className="px-3 py-1 rounded-lg bg-yellow-400/20 text-yellow-400 border border-yellow-400/30 text-xs font-bold hover:bg-yellow-400 hover:text-emerald-950 disabled:opacity-30 disabled:cursor-not-allowed flex items-center space-x-1 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reverse Last Ball ({matchHistoryStack.length})</span>
          </button>
        </div>

        {/* Runs Buttons Grid */}
        <div className="grid grid-cols-6 gap-2">
          {[0, 1, 2, 3, 4, 6].map((run) => (
            <button
              key={run}
              onClick={() => handleQuickRun(run)}
              className={`py-4 rounded-2xl font-extrabold text-xl font-heading shadow-xl transition-all cursor-pointer hover:scale-105 active:scale-95 ${
                run === 4
                  ? 'bg-gradient-to-tr from-amber-500 to-yellow-400 text-emerald-950 border border-yellow-300'
                  : run === 6
                  ? 'bg-gradient-to-tr from-red-600 to-red-500 text-white border border-red-300'
                  : 'bg-emerald-950/90 text-white border border-emerald-700 hover:border-yellow-400'
              }`}
            >
              {run}
            </button>
          ))}
        </div>

        {/* Extras & Wicket Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            onClick={() => { setSelectedExtraType('wide'); setShowExtrasModal(true); }}
            className="py-3 rounded-xl glass-card border border-yellow-500/40 text-yellow-400 font-bold text-xs hover:bg-yellow-400/20 transition-all cursor-pointer"
          >
            + WIDE
          </button>
          <button
            onClick={() => { setSelectedExtraType('noball'); setShowExtrasModal(true); }}
            className="py-3 rounded-xl glass-card border border-red-500/40 text-red-300 font-bold text-xs hover:bg-red-500/20 transition-all cursor-pointer"
          >
            + NO BALL (Free Hit)
          </button>
          <button
            onClick={() => { setSelectedExtraType('bye'); setShowExtrasModal(true); }}
            className="py-3 rounded-xl glass-card border border-emerald-600/40 text-emerald-200 font-bold text-xs hover:bg-emerald-700/30 transition-all cursor-pointer"
          >
            + BYE / LEG BYE
          </button>
          <button
            onClick={handleOpenWicketModal}
            className="py-3 rounded-xl bg-gradient-to-r from-red-600 to-red-700 text-white font-extrabold text-xs shadow-lg hover:brightness-110 transition-all cursor-pointer flex items-center justify-center space-x-1"
          >
            <AlertOctagon className="w-4 h-4" />
            <span>WICKET / RETIRE!</span>
          </button>
        </div>
      </div>

      {/* Umpire Controls Integration */}
      <UmpireControlPanel
        match={match}
        onApplyDecision={handleBallScored}
        onDrsReview={({ team, overturned }) => {
          if (overturned) alert('DRS Review Result: Decision OVERTURNED!');
          else alert('DRS Review Result: Decision UPHELD!');
        }}
        onAddPenaltyRuns={(runs) => {
          const updated = JSON.parse(JSON.stringify(match));
          updated.innings[updated.currentInningsIndex - 1].totalRuns += runs;
          setMatch(updated);
        }}
      />

      {/* EMERGENCY INJURY BOWLER CHANGE MODAL */}
      {showEmergencyBowlerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md p-6 glass-panel rounded-3xl border border-amber-500/40 space-y-4 text-center">
            <div className="w-12 h-12 mx-auto rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center border border-amber-500/40">
              <Activity className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-base font-extrabold text-white font-heading">
                🚑 Emergency Bowler Change (Injury)
              </h3>
              <p className="text-xs text-emerald-300 mt-1">
                Current bowler ({bowlerName}) gets injured mid-over. Select substitute bowler to finish remaining balls.
              </p>
              <p className="text-[10px] text-amber-400 font-bold mt-1">
                ⚠️ Strict Law: Same bowler CANNOT bowl 2 consecutive overs under any circumstances (previous over bowler is locked).
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto text-left">
              {availableEmergencyBowlers.map((p) => {
                const pId = p.playerId || p.id;
                const isSelected = selectedEmergencyBowlerId === pId;
                return (
                  <button
                    key={pId}
                    type="button"
                    onClick={() => setSelectedEmergencyBowlerId(pId)}
                    className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'bg-yellow-400 text-emerald-950 border-yellow-300 font-bold shadow-md'
                        : 'bg-emerald-950 text-emerald-200 border-emerald-800 hover:border-yellow-500/40'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-extrabold">🔴 {p.name}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setShowEmergencyBowlerModal(false)}
                className="w-1/3 py-3 rounded-xl bg-emerald-900 text-emerald-200 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEmergencyBowlerChange}
                disabled={!selectedEmergencyBowlerId}
                className="w-2/3 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-emerald-950 font-extrabold text-xs shadow-lg disabled:opacity-30 cursor-pointer"
              >
                Confirm Substitute Bowler
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRE-BALL 1 CHANGE BATTERS MODAL */}
      {showPreBallBattersModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md p-6 glass-panel rounded-3xl border border-yellow-500/40 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="text-center space-y-1">
              <span className="px-3 py-1 rounded-full bg-yellow-400 text-emerald-950 font-extrabold text-[10px] uppercase">
                Pre-Ball 1 Customisation
              </span>
              <h3 className="text-lg font-extrabold text-white font-heading">Change Opening Batters</h3>
              <p className="text-xs text-emerald-300">Select Striker and Non-Striker before 1st ball is bowled.</p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-yellow-400 font-bold mb-1 uppercase tracking-wider">
                  Striker (Facing 1st Ball)
                </label>
                <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto pr-1">
                  {battingTeamObj?.playingXI?.map((p) => {
                    const pId = p.playerId || p.id;
                    const isSelected = tempStrikerId === pId;
                    return (
                      <button
                        key={pId}
                        type="button"
                        onClick={() => setTempStrikerId(pId)}
                        className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-yellow-400 text-emerald-950 border-yellow-300 font-extrabold shadow-md ring-2 ring-yellow-400/50'
                            : 'bg-emerald-950 text-white border-emerald-800'
                        }`}
                      >
                        <div className="font-extrabold">{p.name}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-emerald-200 font-bold mb-1 uppercase tracking-wider">
                  Non-Striker (Other End)
                </label>
                <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto pr-1">
                  {battingTeamObj?.playingXI
                    ?.filter((p) => (p.playerId || p.id) !== tempStrikerId)
                    .map((p) => {
                      const pId = p.playerId || p.id;
                      const isSelected = tempNonStrikerId === pId;
                      return (
                        <button
                          key={pId}
                          type="button"
                          onClick={() => setTempNonStrikerId(pId)}
                          className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-yellow-400 text-emerald-950 border-yellow-300 font-extrabold shadow-md ring-2 ring-yellow-400/50'
                              : 'bg-emerald-950 text-white border-emerald-800'
                          }`}
                        >
                          <div className="font-extrabold">{p.name}</div>
                        </button>
                      );
                    })}
                </div>
              </div>
            </div>

            <div className="flex space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setShowPreBallBattersModal(false)}
                className="w-1/3 py-3 rounded-xl bg-emerald-900 text-emerald-200 font-bold text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSavePreBallBatters}
                className="w-2/3 py-3 rounded-xl bg-gradient-to-r from-yellow-400 to-amber-500 text-emerald-950 font-extrabold text-xs shadow-lg"
              >
                Save & Update Openers
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRE-BALL 1 CHANGE BOWLER MODAL */}
      {showPreBallBowlerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md p-6 glass-panel rounded-3xl border border-yellow-500/40 space-y-4">
            <div className="text-center space-y-1">
              <span className="px-3 py-1 rounded-full bg-yellow-400 text-emerald-950 font-extrabold text-[10px] uppercase">
                Pre-Ball 1 Customisation
              </span>
              <h3 className="text-lg font-extrabold text-white font-heading">Change Bowler</h3>
              <p className="text-xs text-emerald-300">Select Bowler from squad before 1st ball of over is bowled.</p>
              <p className="text-[10px] text-amber-400 font-bold mt-1">
                ⚠️ Strict Law: Bowler who bowled previous over is locked.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto text-left">
              {availableEndOverBowlers.map((p) => {
                const pId = p.playerId || p.id;
                const isSelected = tempBowlerId === pId;
                return (
                  <button
                    key={pId}
                    type="button"
                    onClick={() => setTempBowlerId(pId)}
                    className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'bg-yellow-400 text-emerald-950 border-yellow-300 font-extrabold shadow-md ring-2 ring-yellow-400/50'
                        : 'bg-emerald-950 text-emerald-200 border-emerald-800 hover:border-yellow-500/40'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold">🔴 {p.name}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setShowPreBallBowlerModal(false)}
                className="w-1/3 py-3 rounded-xl bg-emerald-900 text-emerald-200 font-bold text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSavePreBallBowler}
                className="w-2/3 py-3 rounded-xl bg-gradient-to-r from-yellow-400 to-amber-500 text-emerald-950 font-extrabold text-xs shadow-lg"
              >
                Save & Update Bowler
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EXTRAS SUB-MODAL */}
      {showExtrasModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-sm p-5 glass-panel rounded-2xl border border-yellow-500/40 space-y-4">
            <h3 className="text-base font-bold text-white font-heading">Record Extra Delivery</h3>

            <div className="grid grid-cols-2 gap-2 text-xs">
              {['wide', 'noball', 'bye', 'legbye'].map((type) => (
                <button
                  key={type}
                  onClick={() => setSelectedExtraType(type)}
                  className={`py-2 rounded-lg font-bold uppercase border ${
                    selectedExtraType === type
                      ? 'bg-yellow-400 text-emerald-950 border-yellow-400'
                      : 'bg-emerald-950 text-emerald-300 border-emerald-800'
                  }`}
                >
                  {type === 'noball' ? 'No Ball (Free Hit)' : type}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs text-emerald-300 mb-1">Additional Runs Taken Off Bat/Overthrow</label>
              <div className="flex space-x-2">
                {[0, 1, 2, 3, 4, 6].map((r) => (
                  <button
                    key={r}
                    onClick={() => setExtraSubRuns(r)}
                    className={`flex-1 py-2 rounded font-bold text-xs border ${
                      extraSubRuns === r
                        ? 'bg-yellow-400 text-emerald-950 border-yellow-400'
                        : 'bg-emerald-900 text-white border-emerald-700'
                    }`}
                  >
                    +{r}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex space-x-2 pt-2">
              <button
                onClick={() => setShowExtrasModal(false)}
                className="w-1/2 py-2 rounded bg-emerald-900 text-emerald-200 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmExtra}
                className="w-1/2 py-2 rounded bg-yellow-400 text-emerald-950 text-xs font-bold shadow"
              >
                Confirm Extra
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DECLARE INNINGS CONFIRMATION MODAL */}
      {showDeclareModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-sm p-6 glass-panel rounded-3xl border border-yellow-500/40 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-yellow-500/20 text-yellow-400 flex items-center justify-center mx-auto border border-yellow-500/40 shadow-inner">
              <Flag className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-white font-heading">
              Declare {match.currentInningsIndex === 1 ? '1st' : '2nd'} Innings?
            </h3>
            <p className="text-xs text-emerald-200 leading-relaxed font-medium">
              {match.currentInningsIndex === 1
                ? `Current score of ${currentInn?.totalRuns || 0}/${currentInn?.totalWickets || 0} will be set as the target (${(currentInn?.totalRuns || 0) + 1} runs) and 2nd innings chasing will start.`
                : `Declaring 2nd innings will conclude the match immediately and display the official match winner & scorecard!`}
            </p>
            <div className="flex space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setShowDeclareModal(false)}
                className="w-1/2 py-3 rounded-xl bg-emerald-900/80 hover:bg-emerald-800 text-emerald-200 font-bold text-xs cursor-pointer border border-emerald-700/50"
              >
                No, Resume
              </button>
              <button
                type="button"
                onClick={handleConfirmDeclareInnings}
                className="w-1/2 py-3 rounded-xl bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-600 text-emerald-950 font-extrabold text-xs shadow-lg cursor-pointer hover:brightness-110"
              >
                Yes, Declare Innings
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CANCEL / ABANDON MATCH CONFIRMATION MODAL */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-sm p-6 glass-panel rounded-3xl border border-red-500/40 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-red-500/20 text-red-400 flex items-center justify-center mx-auto border border-red-500/40 shadow-inner">
              <XCircle className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-white font-heading">Cancel & Abandon Match</h3>
            <p className="text-xs text-emerald-200 leading-relaxed font-medium">
              Are you sure you want to cancel and abandon this match? The match will be set to abandoned and you will return to the main dashboard.
            </p>
            <div className="flex space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                className="w-1/2 py-3 rounded-xl bg-emerald-900/80 hover:bg-emerald-800 text-emerald-200 font-bold text-xs cursor-pointer border border-emerald-700/50"
              >
                No, Resume
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCancelModal(false);
                  handleConfirmCancelMatch();
                }}
                className="w-1/2 py-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-700 hover:brightness-110 text-white font-extrabold text-xs shadow-lg cursor-pointer"
              >
                Yes, Cancel Match
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WICKET & RETIREMENT MODAL */}
      {showWicketModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md p-6 glass-panel rounded-3xl border border-red-500/40 space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-white font-heading flex items-center justify-between">
              <span className="flex items-center space-x-2">
                <AlertOctagon className="w-5 h-5 text-red-400" />
                <span>Record Wicket or Retirement</span>
              </span>
              {isFreeHit && (
                <span className="px-2 py-0.5 rounded bg-yellow-400 text-emerald-950 text-[10px] font-bold">
                  FREE HIT RULE
                </span>
              )}
            </h3>

            {isFreeHit && (
              <p className="text-xs text-yellow-300 font-semibold p-2.5 rounded-lg bg-yellow-400/10 border border-yellow-400/30">
                ⚡ ICC Free Hit Rule Active: Only Run Out / Retired / Timed Out is valid.
              </p>
            )}

            {/* Step 1: Wicket / Retirement Type Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs text-emerald-300 font-semibold uppercase tracking-wider">
                Select Dismissal / Retirement Type
              </label>
              <div className="grid grid-cols-3 gap-1.5 text-xs">
                {availableWicketTypes.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setWicketType(w.id)}
                    className={`py-2 px-1 rounded-xl font-bold text-center border transition-all cursor-pointer ${
                      wicketType === w.id
                        ? 'bg-yellow-400 text-emerald-950 border-yellow-300 shadow'
                        : 'bg-emerald-950 text-emerald-300 border-emerald-800 hover:border-emerald-600'
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>

              {wicketType === 'retired_hurt' && (
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-semibold">
                  ℹ️ <strong>Retired Hurt (Law 25.4):</strong> Does NOT count as a lost wicket. Batter CAN return later to resume their innings.
                </div>
              )}
              {wicketType === 'retired_out' && (
                <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-[11px] font-semibold">
                  ⚠️ <strong>Retired Out (Law 25.4):</strong> Counts as a lost wicket (+1 Wicket). Batter CANNOT return to bat.
                </div>
              )}
            </div>

            {/* RUN OUT + RUNS OPTIONS */}
            {wicketType === 'run_out' && (
              <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                <label className="block text-xs font-bold text-amber-300 uppercase tracking-wider">
                  Runs Completed Before Run Out
                </label>
                <div className="grid grid-cols-5 gap-1.5">
                  {[0, 1, 2, 3, 4].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRunOutRuns(r)}
                      className={`py-2 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                        runOutRuns === r
                          ? 'bg-amber-400 text-emerald-950 border-amber-300 shadow-md scale-105'
                          : 'bg-emerald-950 text-emerald-200 border-emerald-800'
                      }`}
                    >
                      +{r} {r === 1 ? 'Run' : 'Runs'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step 2: WHICH BATTER GOT OUT / RETIRED? */}
            <div className="space-y-1.5">
              <label className="block text-xs text-red-300 font-semibold uppercase tracking-wider">
                Which Batter Got Out / Retired? (Tap Name)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDismissedBatterId(currentInn?.strikerId);
                    const avail = getAvailableNextBatters(currentInn?.strikerId);
                    setNextBatterId(avail.length > 0 ? (avail[0].playerId || avail[0].id) : '');
                  }}
                  className={`p-3 rounded-2xl text-left border transition-all cursor-pointer flex flex-col justify-between ${
                    dismissedBatterId === currentInn?.strikerId
                      ? 'bg-red-600/90 text-white border-red-400 shadow-lg ring-2 ring-red-400/50'
                      : 'bg-emerald-950/80 text-emerald-200 border-emerald-800 hover:border-red-500/50'
                  }`}
                >
                  <span className="text-[10px] uppercase font-bold text-red-200 tracking-wider">Striker</span>
                  <span className="text-sm font-extrabold text-white mt-1">🔴 {strikerName}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDismissedBatterId(currentInn?.nonStrikerId);
                    const avail = getAvailableNextBatters(currentInn?.nonStrikerId);
                    setNextBatterId(avail.length > 0 ? (avail[0].playerId || avail[0].id) : '');
                  }}
                  className={`p-3 rounded-2xl text-left border transition-all cursor-pointer flex flex-col justify-between ${
                    dismissedBatterId === currentInn?.nonStrikerId
                      ? 'bg-red-600/90 text-white border-red-400 shadow-lg ring-2 ring-red-400/50'
                      : 'bg-emerald-950/80 text-emerald-200 border-emerald-800 hover:border-red-500/50'
                  }`}
                >
                  <span className="text-[10px] uppercase font-bold text-red-200 tracking-wider">Non-Striker</span>
                  <span className="text-sm font-extrabold text-white mt-1">🔴 {nonStrikerName}</span>
                </button>
              </div>
            </div>

            {/* Fielder Name - Skipped when Free Hit */}
            {!isFreeHit && (wicketType === 'caught' || wicketType === 'run_out' || wicketType === 'stumped') && (
              <div className="space-y-1">
                <label className="block text-xs text-emerald-300 font-semibold">Fielder Name (Optional)</label>
                <input
                  type="text"
                  placeholder="Enter fielder name"
                  value={fielderName}
                  onChange={(e) => setFielderName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-emerald-950 border border-emerald-700 text-white text-xs placeholder-emerald-600 focus:outline-none focus:border-yellow-400"
                />
              </div>
            )}

            {/* Step 3: NEXT INCOMING BATTER */}
            <div className="space-y-1.5 pt-1 border-t border-emerald-800">
              <label className="block text-xs text-yellow-400 font-bold uppercase tracking-wider">
                Select Next Incoming Batter (Includes Retired Hurt Players)
              </label>

              {availableNextBatters.length > 0 ? (
                <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                  {availableNextBatters.map((p) => {
                    const pId = p.playerId || p.id;
                    const isSelected = nextBatterId === pId;
                    const isRetiredHurt = currentInn?.retiredHurtBatters?.includes(String(pId));
                    return (
                      <button
                        key={pId}
                        type="button"
                        onClick={() => setNextBatterId(pId)}
                        className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? 'bg-yellow-400 text-emerald-950 border-yellow-300 font-bold shadow-md ring-2 ring-yellow-400/50'
                            : 'bg-emerald-950 text-emerald-200 border-emerald-800 hover:border-yellow-500/40'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-extrabold">
                            {isRetiredHurt ? `🏥 ${p.name} (Retired Hurt)` : p.name}
                          </div>
                        </div>
                        {isSelected && <UserCheck className="w-4 h-4 text-emerald-950 flex-shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-red-950/80 border border-red-500/40 text-red-200 text-xs font-semibold text-center">
                  ⚠️ All remaining batters in squad have been dismissed or are currently on field. Recording this dismissal will conclude the innings!
                </div>
              )}
            </div>

            <div className="flex space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setShowWicketModal(false)}
                className="w-1/3 py-3 rounded-xl bg-emerald-900 text-emerald-200 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmWicket}
                className="w-2/3 py-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-700 text-white font-extrabold text-xs shadow-lg hover:brightness-110 cursor-pointer"
              >
                Record Dismissal / Retirement
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MATCH COMPLETED WINNER MODAL */}
      {isMatchCompleted && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md p-6 glass-panel rounded-3xl border border-yellow-500/50 text-center space-y-5 shadow-2xl">
            <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-tr from-yellow-400 via-amber-500 to-yellow-600 text-emerald-950 flex items-center justify-center font-bold text-4xl shadow-xl animate-bounce">
              🏆
            </div>

            <div>
              <span className="px-3.5 py-1 rounded-full bg-yellow-400 text-emerald-950 font-extrabold text-[10px] tracking-widest uppercase shadow">
                MATCH COMPLETED
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white font-heading mt-2">
                🎉 MATCH WON BY {match.result?.winner?.toUpperCase()}!
              </h2>
              <p className="text-yellow-300 font-bold text-sm mt-1">
                {match.result?.winner === 'Tied'
                  ? 'Match Ended in a Tie!'
                  : `${match.result?.winner} won by ${match.result?.margin}`}
              </p>
            </div>

            {/* Final Scores Box */}
            <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-emerald-950/80 border border-emerald-700/60 text-xs">
              <div className="border-r border-emerald-800 pr-2">
                <span className="text-emerald-400 font-semibold">{inn1?.battingTeam}</span>
                <div className="text-lg font-bold text-white font-heading">{inn1?.totalRuns}/{inn1?.totalWickets}</div>
                <span className="text-[10px] text-emerald-300">({inn1?.oversBowled} ov)</span>
              </div>
              <div className="pl-2">
                <span className="text-yellow-400 font-semibold">{inn2?.battingTeam || '2nd Inn'}</span>
                <div className="text-lg font-bold text-yellow-400 font-heading">{inn2?.totalRuns || 0}/{inn2?.totalWickets || 0}</div>
                <span className="text-[10px] text-emerald-300">({inn2?.oversBowled || 0} ov)</span>
              </div>
            </div>

            {/* Immediate Post-Match Actions */}
            <div className="space-y-2 pt-2">
              <button
                onClick={onFinishMatch}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-600 text-emerald-950 font-extrabold text-sm shadow-xl flex items-center justify-center space-x-2 cursor-pointer hover:brightness-110"
              >
                <Trophy className="w-4 h-4 fill-current" />
                <span>VIEW FULL SCORECARD & EXIT</span>
              </button>

              <button
                onClick={onExitToDashboard || onFinishMatch}
                className="w-full py-3 rounded-xl bg-emerald-900/80 hover:bg-emerald-800 text-emerald-200 font-bold text-xs flex items-center justify-center space-x-2 cursor-pointer border border-emerald-700/50"
              >
                <span>EXIT TO MATCHES DASHBOARD</span>
              </button>

              <button
                onClick={handleReverseDecision}
                disabled={matchHistoryStack.length === 0}
                className="w-full py-2.5 rounded-xl bg-yellow-400/10 text-yellow-400 border border-yellow-400/30 hover:bg-yellow-400/20 font-bold text-xs flex items-center justify-center space-x-2 transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Undo Last Ball ({matchHistoryStack.length} reversible)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BOWLER CHANGE MODAL (End of Over) */}
      {showBowlerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md p-6 glass-panel rounded-3xl border border-yellow-500/40 text-center space-y-4">
            <h3 className="text-base font-bold text-white font-heading">Over Complete! Select Next Bowler</h3>
            <p className="text-xs text-emerald-300">
              Same bowler cannot bowl 2 consecutive overs. Max overs: {match.rules?.maxOversPerBowler}
            </p>

            <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto text-left">
              {availableEndOverBowlers.map((p) => {
                const pId = p.playerId || p.id;
                const isSelected = selectedNewBowlerId === pId;
                return (
                  <button
                    key={pId}
                    type="button"
                    onClick={() => setSelectedNewBowlerId(pId)}
                    className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'bg-yellow-400 text-emerald-950 border-yellow-300 font-bold shadow-md'
                        : 'bg-emerald-950 text-emerald-200 border-emerald-800 hover:border-yellow-500/40'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold">🔴 {p.name}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              onClick={handleConfirmBowlerChange}
              disabled={!selectedNewBowlerId}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-yellow-400 to-amber-500 text-emerald-950 font-extrabold text-xs shadow-lg disabled:opacity-30 cursor-pointer"
            >
              Confirm Bowler for Over #{currentInn?.overs?.length + 1}
            </button>
          </div>
        </div>
      )}

      {/* 1ST INNINGS COMPLETED & 2ND INNINGS SETUP MODAL */}
      {needsSecondInningsSetup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md p-6 glass-panel rounded-3xl border border-yellow-500/50 text-center space-y-5 shadow-2xl">
            <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-tr from-yellow-400 to-amber-500 text-emerald-950 flex items-center justify-center font-bold text-3xl shadow-xl">
              🏆
            </div>

            <div>
              <span className="px-3 py-1 rounded-full bg-emerald-800 text-emerald-200 text-[10px] font-bold tracking-widest uppercase">
                Innings Break
              </span>
              <h2 className="text-2xl font-extrabold text-white font-heading mt-1">
                1st Innings Completed!
              </h2>
              <p className="text-emerald-300 text-xs mt-1">
                {inn1?.battingTeam}: <strong className="text-white">{inn1?.totalRuns}/{inn1?.totalWickets}</strong> ({inn1?.oversBowled} Overs)
              </p>
            </div>

            {/* Target Display Box */}
            <div className="p-4 rounded-2xl bg-yellow-400/20 border border-yellow-400/50 space-y-1">
              <span className="text-xs text-yellow-300 font-bold uppercase tracking-wider">
                Target for {inn2?.battingTeam}
              </span>
              <div className="text-4xl font-extrabold text-yellow-400 font-heading">
                {inn2?.target} RUNS
              </div>
              <p className="text-xs text-white">
                Need {inn2?.target} runs from {match.totalOvers} Overs (RRR: {(inn2?.target / match.totalOvers).toFixed(2)})
              </p>
            </div>

            {/* Select 2nd Innings Openers & Opening Bowler */}
            <div className="space-y-3 text-left text-xs">
              <div className="font-bold text-yellow-400 uppercase tracking-wider text-[11px] border-b border-emerald-800 pb-1">
                Set 2nd Innings Players
              </div>

              <div>
                <label className="block text-emerald-200 font-semibold mb-1">Striker (Chasing Batter 1)</label>
                <div className="grid grid-cols-2 gap-1.5 max-h-28 overflow-y-auto">
                  {((match.teamA.name === inn2?.battingTeam ? (match.teamA.playingXI || match.teamA.players) : (match.teamB.playingXI || match.teamB.players)) || []).map(p => {
                    const pId = p.playerId || p.id;
                    const isSelected = secondInnStrikerId === pId;
                    return (
                      <button
                        key={pId}
                        type="button"
                        onClick={() => setSecondInnStrikerId(pId)}
                        className={`p-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          isSelected ? 'bg-yellow-400 text-emerald-950 border-yellow-300' : 'bg-emerald-950 text-white border-emerald-800'
                        }`}
                      >
                        {p.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-emerald-200 font-semibold mb-1">Non-Striker (Chasing Batter 2)</label>
                <div className="grid grid-cols-2 gap-1.5 max-h-28 overflow-y-auto">
                  {((match.teamA.name === inn2?.battingTeam ? (match.teamA.playingXI || match.teamA.players) : (match.teamB.playingXI || match.teamB.players)) || [])
                    .filter(p => (p.playerId || p.id) !== secondInnStrikerId)
                    .map(p => {
                      const pId = p.playerId || p.id;
                      const isSelected = secondInnNonStrikerId === pId;
                      return (
                        <button
                          key={pId}
                          type="button"
                          onClick={() => setSecondInnNonStrikerId(pId)}
                          className={`p-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                            isSelected ? 'bg-yellow-400 text-emerald-950 border-yellow-300' : 'bg-emerald-950 text-white border-emerald-800'
                          }`}
                        >
                          {p.name}
                        </button>
                      );
                    })}
                </div>
              </div>

              <div>
                <label className="block text-emerald-200 font-semibold mb-1">Opening Bowler (Defending Team)</label>
                <div className="grid grid-cols-2 gap-1.5 max-h-28 overflow-y-auto">
                  {((match.teamA.name === inn2?.bowlingTeam ? (match.teamA.playingXI || match.teamA.players) : (match.teamB.playingXI || match.teamB.players)) || []).map(p => {
                    const pId = p.playerId || p.id;
                    const isSelected = secondInnBowlerId === pId;
                    return (
                      <button
                        key={pId}
                        type="button"
                        onClick={() => setSecondInnBowlerId(pId)}
                        className={`p-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          isSelected ? 'bg-yellow-400 text-emerald-950 border-yellow-300' : 'bg-emerald-950 text-white border-emerald-800'
                        }`}
                      >
                        🔴 {p.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Reverse 1st Innings Last Ball & Start 2nd Innings Action Buttons */}
            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={handleReverseDecision}
                disabled={matchHistoryStack.length === 0}
                className="w-full py-3 rounded-xl bg-yellow-400/20 text-yellow-400 border border-yellow-400/40 hover:bg-yellow-400 hover:text-emerald-950 font-extrabold text-xs flex items-center justify-center space-x-2 transition-all cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>REVERSE LAST BALL OF 1ST INNINGS (UNDO)</span>
              </button>

              <button
                onClick={handleStartSecondInnings}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-yellow-400 to-amber-500 text-emerald-950 font-extrabold text-sm shadow-xl hover:brightness-110 transition-all cursor-pointer"
              >
                Start 2nd Innings Chasing
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
