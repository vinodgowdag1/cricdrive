// Core ICC-compliant Cricket Scoring Logic Engine for CricDrive

export const WICKET_TYPES = [
  { id: 'bowled', label: 'Bowled', requiresFielder: false, validOnFreeHit: false, validOnNoBall: false },
  { id: 'caught', label: 'Caught', requiresFielder: true, validOnFreeHit: false, validOnNoBall: false },
  { id: 'lbw', label: 'LBW', requiresFielder: false, validOnFreeHit: false, validOnNoBall: false },
  { id: 'run_out', label: 'Run Out', requiresFielder: true, validOnFreeHit: true, validOnNoBall: true },
  { id: 'stumped', label: 'Stumped', requiresFielder: true, validOnFreeHit: false, validOnNoBall: false },
  { id: 'hit_wicket', label: 'Hit Wicket', requiresFielder: false, validOnFreeHit: false, validOnNoBall: false },
  { id: 'retired_out', label: 'Retired Out', requiresFielder: false, validOnFreeHit: true, validOnNoBall: true },
  { id: 'retired_hurt', label: 'Retired Hurt', requiresFielder: false, validOnFreeHit: true, validOnNoBall: true },
  { id: 'timed_out', label: 'Timed Out', requiresFielder: false, validOnFreeHit: true, validOnNoBall: true },
  { id: 'obstructing', label: 'Obstructing Field', requiresFielder: false, validOnFreeHit: true, validOnNoBall: true }
];

export const isValidDismissalForFreeHit = (wicketTypeId) => {
  const item = WICKET_TYPES.find((w) => w.id === wicketTypeId);
  return item ? item.validOnFreeHit : false;
};

export const processBallDelivery = (currentMatch, ballPayload) => {
  if (!currentMatch) return currentMatch;

  // Deep clone match state
  const match = JSON.parse(JSON.stringify(currentMatch));
  const innIdx = Math.max(1, match.currentInningsIndex || 1);
  match.currentInningsIndex = innIdx;
  const currentInnings = match.innings[innIdx - 1] || match.innings[0];

  if (!currentInnings || currentInnings.isCompleted) return match;

  // Defensive structures initialization to prevent runtime crashes
  currentInnings.totalRuns = currentInnings.totalRuns || 0;
  currentInnings.totalWickets = currentInnings.totalWickets || 0;
  currentInnings.extras = currentInnings.extras || { wides: 0, noballs: 0, byes: 0, legbyes: 0, penalty: 0 };
  currentInnings.battingCard = currentInnings.battingCard || currentInnings.batterStats || [];
  currentInnings.bowlingCard = currentInnings.bowlingCard || currentInnings.bowlerStats || [];
  currentInnings.overs = currentInnings.overs || [];
  currentInnings.fallOfWickets = currentInnings.fallOfWickets || [];

  const {
    runsScored = 0,
    extraType = null, // 'wide' | 'noball' | 'bye' | 'legbye' | null
    extraRuns = 0,
    isWicket = false,
    wicketType = null,
    dismissedPlayerId = null,
    fielderName = '',
    newBatterId = null
  } = ballPayload;

  const wideVal = match.rules?.wideRunValue ?? 1;
  const noBallVal = match.rules?.noBallRunValue ?? 1;

  // Determine if this delivery is legally valid (counts toward the 6-ball over)
  const isLegalDelivery = extraType !== 'wide' && extraType !== 'noball';

  // Free hit validation
  const wasFreeHit = currentInnings.isFreeHit || false;
  if (wasFreeHit && isWicket && !isValidDismissalForFreeHit(wicketType)) {
    console.warn(`[Free Hit Enforcement] ${wicketType} is NOT a valid dismissal on a Free Hit!`);
    return currentMatch;
  }

  // Calculate runs added to total
  let totalBallRuns = 0;
  let batterRuns = 0;
  let extrasAdded = { wides: 0, noballs: 0, byes: 0, legbyes: 0, penalty: 0 };

  if (extraType === 'wide') {
    extrasAdded.wides = wideVal + extraRuns;
    totalBallRuns = wideVal + extraRuns;
    batterRuns = 0;
  } else if (extraType === 'noball') {
    extrasAdded.noballs = noBallVal;
    batterRuns = runsScored;
    totalBallRuns = noBallVal + runsScored + extraRuns;
  } else if (extraType === 'bye') {
    extrasAdded.byes = runsScored + extraRuns;
    totalBallRuns = runsScored + extraRuns;
    batterRuns = 0;
  } else if (extraType === 'legbye') {
    extrasAdded.legbyes = runsScored + extraRuns;
    totalBallRuns = runsScored + extraRuns;
    batterRuns = 0;
  } else {
    batterRuns = runsScored;
    totalBallRuns = runsScored;
  }

  // Update total runs and extras
  currentInnings.totalRuns += totalBallRuns;
  currentInnings.extras.wides = (currentInnings.extras.wides || 0) + extrasAdded.wides;
  currentInnings.extras.noballs = (currentInnings.extras.noballs || 0) + extrasAdded.noballs;
  currentInnings.extras.byes = (currentInnings.extras.byes || 0) + extrasAdded.byes;
  currentInnings.extras.legbyes = (currentInnings.extras.legbyes || 0) + extrasAdded.legbyes;

  // Track overs array structure
  let overs = currentInnings.overs || [];
  let currentOver = overs[overs.length - 1];

  const currentLegalBallsInOver = currentOver
    ? currentOver.balls.filter(b => b.isLegalDelivery).length
    : 0;

  if (!currentOver || currentLegalBallsInOver >= 6) {
    currentOver = {
      overNumber: overs.length + 1,
      bowlerId: currentInnings.currentBowlerId,
      bowlerName: getPlayerName(match, currentInnings.currentBowlerId),
      balls: [],
      runsInOver: 0,
      maiden: false
    };
    overs.push(currentOver);
  }

  const isNextFreeHit = extraType === 'noball' ? true : (wasFreeHit && extraType !== null && extraType === 'wide' ? true : false);
  const targetDismissedId = dismissedPlayerId || currentInnings.strikerId;

  // Construct ball record
  const ballRecord = {
    ballNumberInOver: currentLegalBallsInOver + (isLegalDelivery ? 1 : 0),
    isLegalDelivery,
    runsScored: batterRuns,
    totalBallRuns,
    extraType,
    extraRuns,
    isWicket,
    wicketType,
    dismissedPlayerId: isWicket ? targetDismissedId : null,
    dismissedPlayerName: isWicket && targetDismissedId ? getPlayerName(match, targetDismissedId) : null,
    fielderName,
    strikerId: currentInnings.strikerId,
    strikerName: getPlayerName(match, currentInnings.strikerId),
    nonStrikerId: currentInnings.nonStrikerId,
    nonStrikerName: getPlayerName(match, currentInnings.nonStrikerId),
    bowlerId: currentInnings.currentBowlerId,
    bowlerName: getPlayerName(match, currentInnings.currentBowlerId),
    wasFreeHit,
    timestamp: new Date().toISOString()
  };

  currentOver.balls.push(ballRecord);
  currentOver.runsInOver += totalBallRuns;

  // Update Batting Card statistics for Striker
  const strikerName = getPlayerName(match, currentInnings.strikerId);
  let strikerCard = currentInnings.battingCard.find(
    b => String(b.playerId) === String(currentInnings.strikerId) || String(b.id) === String(currentInnings.strikerId) || b.name === strikerName
  );
  if (!strikerCard) {
    strikerCard = {
      playerId: currentInnings.strikerId,
      id: currentInnings.strikerId,
      name: strikerName,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      sr: 0,
      howOut: 'Not Out'
    };
    currentInnings.battingCard.push(strikerCard);
  }

  if (extraType !== 'wide') {
    strikerCard.balls += 1;
  }
  strikerCard.runs += batterRuns;
  if (batterRuns === 4) strikerCard.fours += 1;
  if (batterRuns === 6) strikerCard.sixes += 1;
  strikerCard.sr = strikerCard.balls > 0 ? Number(((strikerCard.runs / strikerCard.balls) * 100).toFixed(1)) : 0;

  // Update Bowling Card statistics for current Bowler
  const bowlerName = getPlayerName(match, currentInnings.currentBowlerId);
  let bowlerCard = currentInnings.bowlingCard.find(
    b => String(b.playerId) === String(currentInnings.currentBowlerId) || String(b.id) === String(currentInnings.currentBowlerId) || b.name === bowlerName
  );
  if (!bowlerCard) {
    bowlerCard = {
      playerId: currentInnings.currentBowlerId,
      id: currentInnings.currentBowlerId,
      name: bowlerName,
      overs: 0,
      maidens: 0,
      runs: 0,
      wickets: 0,
      economy: 0
    };
    currentInnings.bowlingCard.push(bowlerCard);
  }

  if (extraType !== 'bye' && extraType !== 'legbye') {
    bowlerCard.runs += totalBallRuns;
  }

  // Wicket & Retirement Logic
  if (isWicket) {
    // Retired Hurt does NOT count as a lost wicket for team
    if (wicketType !== 'retired_hurt') {
      currentInnings.totalWickets += 1;
    }

    // Credit wicket to bowler if applicable
    if (wicketType !== 'run_out' && wicketType !== 'retired_out' && wicketType !== 'retired_hurt' && wicketType !== 'obstructing') {
      bowlerCard.wickets += 1;
    }

    // Set howOut text on batter card
    const targetDismissedIdStr = String(targetDismissedId);
    const dismissedName = getPlayerName(match, targetDismissedId);
    let outBatterCard = currentInnings.battingCard.find(
      b => String(b.playerId) === targetDismissedIdStr || String(b.id) === targetDismissedIdStr || b.name === targetDismissedId || b.name === dismissedName
    );

    if (!outBatterCard && targetDismissedId) {
      outBatterCard = {
        playerId: targetDismissedId,
        id: targetDismissedId,
        name: getPlayerName(match, targetDismissedId),
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        sr: 0,
        howOut: 'Not Out'
      };
      currentInnings.battingCard.push(outBatterCard);
    }
    if (outBatterCard) {
      outBatterCard.howOut = formatHowOut(wicketType, currentOver.bowlerName, fielderName);
    }

    // Fall of Wicket record (only if actually dismissed or retired out)
    if (wicketType !== 'retired_hurt') {
      currentInnings.fallOfWickets.push({
        wicketNum: currentInnings.totalWickets,
        runs: currentInnings.totalRuns,
        over: calculateOversFloat(overs),
        batterOut: getPlayerName(match, targetDismissedId)
      });
    } else {
      currentInnings.retiredHurtBatters = currentInnings.retiredHurtBatters || [];
      if (!currentInnings.retiredHurtBatters.includes(targetDismissedIdStr)) {
        currentInnings.retiredHurtBatters.push(targetDismissedIdStr);
      }
    }

    // Replace dismissed/retired batter with new batter
    if (newBatterId) {
      const isStrikerOut = String(targetDismissedId) === String(currentInnings.strikerId);
      const isNonStrikerOut = String(targetDismissedId) === String(currentInnings.nonStrikerId);

      if (isStrikerOut) {
        currentInnings.strikerId = newBatterId;
      } else if (isNonStrikerOut) {
        currentInnings.nonStrikerId = newBatterId;
      } else {
        currentInnings.strikerId = newBatterId;
      }

      // If returning retired hurt batter, remove from retiredHurtBatters list and reset howOut
      const newBatterIdStr = String(newBatterId);
      if (currentInnings.retiredHurtBatters?.includes(newBatterIdStr)) {
        currentInnings.retiredHurtBatters = currentInnings.retiredHurtBatters.filter(id => id !== newBatterIdStr);
      }

      let newBatterCard = currentInnings.battingCard.find(
        b => String(b.playerId || b.id) === newBatterIdStr
      );
      if (!newBatterCard) {
        newBatterCard = {
          playerId: newBatterId,
          id: newBatterId,
          name: getPlayerName(match, newBatterId),
          runs: 0,
          balls: 0,
          fours: 0,
          sixes: 0,
          sr: 0,
          howOut: 'Not Out'
        };
        currentInnings.battingCard.push(newBatterCard);
      } else {
        newBatterCard.howOut = 'Not Out';
      }
    }
  }

  // Recalculate overs float
  const totalLegalBalls = overs.reduce((sum, o) => sum + o.balls.filter(b => b.isLegalDelivery).length, 0);
  currentInnings.oversBowled = Number((Math.floor(totalLegalBalls / 6) + (totalLegalBalls % 6) / 10).toFixed(1));

  // Update Bowler's overs float & economy rate
  const bowlerLegalBalls = overs.reduce((sum, o) => {
    if (String(o.bowlerId) === String(currentInnings.currentBowlerId)) {
      return sum + o.balls.filter(b => b.isLegalDelivery).length;
    }
    return sum;
  }, 0);

  bowlerCard.overs = Number((Math.floor(bowlerLegalBalls / 6) + (bowlerLegalBalls % 6) / 10).toFixed(1));
  const bowlerOversDecimal = Math.floor(bowlerLegalBalls / 6) + (bowlerLegalBalls % 6) / 6;
  bowlerCard.economy = bowlerOversDecimal > 0 ? Number((bowlerCard.runs / bowlerOversDecimal).toFixed(2)) : 0;

  // Check if over was a maiden over
  if (currentOver.balls.filter(b => b.isLegalDelivery).length === 6 && currentOver.runsInOver === 0) {
    currentOver.maiden = true;
    bowlerCard.maidens += 1;
  }

  // Set Free Hit state for next ball
  currentInnings.isFreeHit = isNextFreeHit;

  // Strike rotation logic
  const runsToRotate = extraType === 'wide' ? extraRuns : (extraType === 'noball' ? runsScored + extraRuns : runsScored);
  if (runsToRotate % 2 !== 0) {
    const temp = currentInnings.strikerId;
    currentInnings.strikerId = currentInnings.nonStrikerId;
    currentInnings.nonStrikerId = temp;
  }

  // End of Over check (6 legal balls completed)
  const overCompleted = currentOver.balls.filter(b => b.isLegalDelivery).length === 6;
  if (overCompleted) {
    const temp = currentInnings.strikerId;
    currentInnings.strikerId = currentInnings.nonStrikerId;
    currentInnings.nonStrikerId = temp;
    currentInnings.needsBowlerChange = true;
  }

  currentInnings.overs = overs;

  // Innings / Match Completion Checks
  const squadSize = match.squadSize || match.teamA?.playingXI?.length || match.teamA?.players?.length || 11;
  const maxWickets = squadSize - 1;

  // Check 2nd Innings Target Chased Success
  if (match.currentInningsIndex === 2 && currentInnings.target) {
    if (currentInnings.totalRuns >= currentInnings.target) {
      currentInnings.isCompleted = true;
      match.status = 'completed';
      const wicketsLeft = maxWickets - currentInnings.totalWickets;
      const totalBallsMax = match.totalOvers * 6;
      const ballsLeft = totalBallsMax - totalLegalBalls;
      match.result = {
        winner: currentInnings.battingTeam,
        margin: `${wicketsLeft} wickets (with ${ballsLeft} balls remaining)`,
        playerOfMatch: findTopPerformer(match)
      };
      return match;
    }
  }

  // Check all out or max overs reached
  if (currentInnings.totalWickets >= maxWickets || totalLegalBalls >= match.totalOvers * 6) {
    return declareInnings(match);
  }

  return match;
};

// Declare Innings Helper
export const declareInnings = (currentMatch) => {
  const match = JSON.parse(JSON.stringify(currentMatch));
  const innIdx = Math.max(1, match.currentInningsIndex || 1);
  match.currentInningsIndex = innIdx;
  const currentInnings = match.innings[innIdx - 1] || match.innings[0];
  if (!currentInnings) return match;

  currentInnings.isCompleted = true;

  if (match.currentInningsIndex === 1) {
    // Start 2nd Innings
    match.currentInningsIndex = 2;
    const targetRuns = currentInnings.totalRuns + 1;

    match.innings.push({
      inningsNumber: 2,
      battingTeam: match.toss.decision === 'bat'
        ? (match.toss.winner === match.teamA.name ? match.teamB.name : match.teamA.name)
        : match.toss.winner,
      bowlingTeam: currentInnings.battingTeam,
      totalRuns: 0,
      totalWickets: 0,
      oversBowled: 0,
      target: targetRuns,
      isCompleted: false,
      fallOfWickets: [],
      extras: { wides: 0, noballs: 0, byes: 0, legbyes: 0, penalty: 0 },
      battingCard: [],
      bowlingCard: [],
      overs: [],
      strikerId: null,
      nonStrikerId: null,
      currentBowlerId: null
    });
  } else {
    // 2nd Innings declared / complete -> determine result
    match.status = 'completed';
    const firstInnings = match.innings[0];
    if (currentInnings.totalRuns < firstInnings.totalRuns) {
      const marginRuns = firstInnings.totalRuns - currentInnings.totalRuns;
      match.result = {
        winner: firstInnings.battingTeam,
        margin: `${marginRuns} runs`,
        playerOfMatch: findTopPerformer(match)
      };
    } else if (currentInnings.totalRuns === firstInnings.totalRuns) {
      match.result = {
        winner: 'Tied',
        margin: 'Match Tied',
        playerOfMatch: findTopPerformer(match)
      };
    } else {
      const wicketsLeft = (match.teamA?.playingXI?.length || 11) - 1 - currentInnings.totalWickets;
      match.result = {
        winner: currentInnings.battingTeam,
        margin: `${wicketsLeft} wickets`,
        playerOfMatch: findTopPerformer(match)
      };
    }
  }

  return match;
};

// Format Dismissal Description
const formatHowOut = (wicketType, bowlerName, fielderName) => {
  switch (wicketType) {
    case 'bowled':
      return `b ${bowlerName}`;
    case 'caught':
      return fielderName ? `c ${fielderName} b ${bowlerName}` : `c & b ${bowlerName}`;
    case 'lbw':
      return `lbw b ${bowlerName}`;
    case 'run_out':
      return fielderName ? `run out (${fielderName})` : `run out`;
    case 'stumped':
      return fielderName ? `st ${fielderName} b ${bowlerName}` : `stumped b ${bowlerName}`;
    case 'hit_wicket':
      return `hit wicket b ${bowlerName}`;
    case 'retired_out':
      return `retired out`;
    case 'retired_hurt':
      return `retired hurt`;
    case 'timed_out':
      return `timed out`;
    case 'obstructing':
      return `obstructing field`;
    default:
      return `out`;
  }
};

// Calculate overs float helper
const calculateOversFloat = (overs) => {
  const totalLegal = overs.reduce((sum, o) => sum + o.balls.filter(b => b.isLegalDelivery).length, 0);
  return Number((Math.floor(totalLegal / 6) + (totalLegal % 6) / 10).toFixed(1));
};

// Player of the Match Finder
export const findTopPerformer = (match) => {
  let topPlayer = 'Player of Match';
  let topScore = -1;

  match.innings?.forEach((inn) => {
    inn.battingCard?.forEach((b) => {
      const score = b.runs + b.fours * 2 + b.sixes * 3;
      if (score > topScore) {
        topScore = score;
        topPlayer = b.name;
      }
    });
    inn.bowlingCard?.forEach((b) => {
      const score = b.wickets * 25 - b.runs * 0.5;
      if (score > topScore) {
        topScore = score;
        topPlayer = b.name;
      }
    });
  });

  return topPlayer;
};

export const getPlayerName = (match, playerId) => {
  if (!playerId) return 'Player';
  const targetStr = String(playerId);
  const team1List = match.teamA?.playingXI || match.teamA?.players || [];
  const team2List = match.teamB?.playingXI || match.teamB?.players || [];
  const allXI = [...team1List, ...team2List];
  const p = allXI.find(
    (item) =>
      String(item.playerId) === targetStr ||
      String(item.id) === targetStr ||
      item.name === playerId
  );
  return p ? p.name : playerId;
};

export const formatBallText = (b) => {
  if (!b) return '0';
  if (b.isWicket && !b.runsScored) return 'W';
  if (b.isWicket && b.runsScored > 0) return `W+${b.runsScored}`;

  if (b.extraType === 'bye') {
    const runs = b.extraRuns !== undefined ? b.extraRuns : (b.runsScored || 1);
    return `${runs}B`;
  }
  if (b.extraType === 'legbye') {
    const runs = b.extraRuns !== undefined ? b.extraRuns : (b.runsScored || 1);
    return `${runs}LB`;
  }
  if (b.extraType === 'wide') {
    const extra = b.extraRuns || 1;
    const batRuns = b.runsScored || 0;
    const total = extra + batRuns;
    return total > 1 ? `Wd+${total - 1}` : 'Wd';
  }
  if (b.extraType === 'noball') {
    const batRuns = b.runsScored || 0;
    return batRuns > 0 ? `Nb+${batRuns}` : 'Nb';
  }
  return String(b.runsScored ?? 0);
};
