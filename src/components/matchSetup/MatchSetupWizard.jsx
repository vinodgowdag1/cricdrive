import React, { useState } from 'react';
import { ArrowLeft, Settings, Coins, Play, UserPlus, AlertCircle, Search, User, Check, Shield } from 'lucide-react';
import { searchUsersInStorage } from '../../services/storage';
import { apiSearchUsers } from '../../services/api';

// Interactive Search & Select Player Component with Guest Fallback
const PlayerSearchInput = ({
  playerIndex,
  player,
  currentSquad,
  onSelectPlayer
}) => {
  const [query, setQuery] = useState(player.name || '');
  const [results, setResults] = useState([]);
  const [isOpen, setIsOpen] = useState(false);

  const handleInputChange = async (e) => {
    const val = e.target.value;
    setQuery(val);

    if (!val.trim()) {
      setResults([]);
      setIsOpen(false);
      onSelectPlayer({ name: '', isGuest: true });
      return;
    }

    // Search both Local Storage & Express Backend API
    const localRes = searchUsersInStorage(val);
    const apiRes = await apiSearchUsers(val);

    // Merge and deduplicate by playerId or id
    const combined = [...apiRes, ...localRes];
    const uniqueMap = new Map();
    combined.forEach((u) => {
      if (u && (u.playerId || u.id) && !uniqueMap.has(u.playerId || u.id)) {
        uniqueMap.set(u.playerId || u.id, u);
      }
    });

    setResults(Array.from(uniqueMap.values()));
    setIsOpen(true);
  };

  const handleSelectUser = (u) => {
    // Prevent adding same Player ID twice to squad
    const isDuplicate = currentSquad.some(
      (p, idx) => idx !== playerIndex && p.playerId && p.playerId === u.playerId
    );

    if (isDuplicate) {
      alert(`Player "${u.name}" (${u.playerId}) is already added to this squad.`);
      return;
    }

    setQuery(u.name);
    setIsOpen(false);
    onSelectPlayer({
      id: u.id,
      playerId: u.playerId,
      name: u.name,
      username: u.username,
      isGuest: false
    });
  };

  const handleAddAsGuest = () => {
    if (!query.trim()) return;
    setIsOpen(false);
    onSelectPlayer({
      id: `guest_${Date.now()}_${playerIndex}`,
      playerId: `GUEST_${Date.now()}_${playerIndex}`,
      name: query.trim(),
      isGuest: true
    });
  };

  return (
    <div className="relative flex-1">
      <div className="relative">
        <input
          type="text"
          required
          placeholder={`Enter player ${playerIndex + 1} name or search by ID/@username`}
          value={query}
          onChange={handleInputChange}
          onFocus={() => query.trim().length >= 1 && setIsOpen(true)}
          className={`w-full px-3 py-2 rounded-lg bg-emerald-950 border text-xs focus:outline-none transition-all ${
            player.playerId && !player.isGuest
              ? 'border-yellow-400 text-yellow-300 font-bold pr-20'
              : 'border-emerald-700 text-white placeholder-emerald-600 focus:border-yellow-400'
          }`}
        />
        {player.playerId && !player.isGuest && (
          <span className="absolute right-2 top-1.5 text-[10px] bg-yellow-400/20 text-yellow-300 font-mono px-1.5 py-0.5 rounded border border-yellow-400/40 font-extrabold pointer-events-none">
            {player.playerId}
          </span>
        )}
        {player.isGuest && player.name && (
          <span className="absolute right-2 top-1.5 text-[10px] bg-emerald-800/60 text-emerald-300 font-mono px-1.5 py-0.5 rounded border border-emerald-600/40 font-bold pointer-events-none">
            Guest
          </span>
        )}
      </div>

      {/* Interactive Dropdown Search Results */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1 z-50 bg-emerald-950 border border-yellow-500/40 rounded-xl shadow-2xl overflow-hidden max-h-48 overflow-y-auto">
          {results.length > 0 ? (
            <div className="divide-y divide-emerald-900">
              {results.map((u) => {
                const isDuplicate = currentSquad.some(
                  (p, idx) => idx !== playerIndex && p.playerId && p.playerId === u.playerId
                );
                return (
                  <div
                    key={u.playerId || u.id}
                    onClick={() => !isDuplicate && handleSelectUser(u)}
                    className={`p-2.5 text-xs flex items-center justify-between transition-colors cursor-pointer ${
                      isDuplicate
                        ? 'opacity-40 bg-emerald-950/80 cursor-not-allowed'
                        : 'hover:bg-yellow-400/20'
                    }`}
                  >
                    <div className="flex items-center space-x-1.5">
                      <User className="w-3.5 h-3.5 text-yellow-400" />
                      <span className="font-extrabold text-white">{u.name}</span>
                      {u.username && (
                        <span className="text-yellow-400 font-semibold text-[11px]">(@{u.username})</span>
                      )}
                    </div>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-yellow-400/10 text-yellow-400 font-bold border border-yellow-400/30">
                      {u.playerId}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-3 text-center space-y-1.5">
              <p className="text-[11px] text-emerald-300">No registered player matches "{query}"</p>
              <button
                type="button"
                onClick={handleAddAsGuest}
                className="w-full py-1.5 rounded-lg bg-yellow-400/20 hover:bg-yellow-400 text-yellow-300 hover:text-emerald-950 font-bold text-[11px] transition-all cursor-pointer border border-yellow-400/40 flex items-center justify-center space-x-1"
              >
                <span>+ Add as Guest Player "{query}"</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const MatchSetupWizard = ({ onCancel, onMatchCreated, initialConfig }) => {
  const [step, setStep] = useState(1); // 1: Match & Team Config | 2: Player Names | 3: Toss
  const [validationError, setValidationError] = useState('');

  // Match State Setup
  const [totalOvers, setTotalOvers] = useState(initialConfig?.totalOvers || 20);
  const [squadSize, setSquadSize] = useState(11);
  const [venue, setVenue] = useState(initialConfig?.venue || '');

  // Team Names
  const [team1Name, setTeam1Name] = useState(initialConfig?.team1Name || initialConfig?.teamA || '');
  const [team2Name, setTeam2Name] = useState(initialConfig?.team2Name || initialConfig?.teamB || '');

  // Player Lists for Team 1 and Team 2
  const [team1Players, setTeam1Players] = useState(
    Array.from({ length: 11 }, () => ({ name: '', isGuest: true }))
  );
  const [team2Players, setTeam2Players] = useState(
    Array.from({ length: 11 }, () => ({ name: '', isGuest: true }))
  );

  // Default ICC Rules
  const rules = {
    powerplayOvers: Math.round((Number(totalOvers) || 20) * 0.3),
    freeHitOnNoBall: true,
    wideRunValue: 1,
    noBallRunValue: 1,
    maxOversPerBowler: Math.max(1, Math.floor((Number(totalOvers) || 20) / 5))
  };

  // Toss State
  const [tossWinner, setTossWinner] = useState('Team 1'); // 'Team 1' or 'Team 2'
  const [tossDecision, setTossDecision] = useState('bat'); // 'bat' or 'bowl'
  const [isFlipping, setIsFlipping] = useState(false);

  // Update squad size and resize player arrays
  const handleSquadSizeChange = (val) => {
    const parsed = parseInt(val, 10);
    const size = isNaN(parsed) ? 11 : Math.max(1, Math.min(100, parsed));
    setSquadSize(val);

    setTeam1Players((prev) => {
      const updated = [...prev];
      while (updated.length < size) updated.push({ name: '', isGuest: true });
      return updated.slice(0, size);
    });

    setTeam2Players((prev) => {
      const updated = [...prev];
      while (updated.length < size) updated.push({ name: '', isGuest: true });
      return updated.slice(0, size);
    });
  };

  // STEP 1 VALIDATION: Must enter team names!
  const handleGoToStep2 = () => {
    if (!team1Name.trim() || !team2Name.trim()) {
      setValidationError('⚠️ Please enter names for both Team 1 and Team 2 to continue.');
      return;
    }
    setValidationError('');
    setStep(2);
  };

  // STEP 2 VALIDATION: Must enter ALL player names for both teams!
  const handleGoToStep3 = () => {
    const size = Number(squadSize) || 11;
    const t1Incomplete = team1Players.slice(0, size).some((p) => !p.name || !p.name.trim());
    const t2Incomplete = team2Players.slice(0, size).some((p) => !p.name || !p.name.trim());

    if (t1Incomplete || t2Incomplete) {
      setValidationError(
        `⚠️ Please enter all ${size} player names for both ${team1Name || 'Team 1'} and ${team2Name || 'Team 2'} to continue.`
      );
      return;
    }

    setValidationError('');
    setStep(3);
  };

  const handleFlipCoin = () => {
    setIsFlipping(true);
    setTimeout(() => {
      const winner = Math.random() > 0.5 ? 'Team 1' : 'Team 2';
      setTossWinner(winner);
      setIsFlipping(false);
    }, 1500);
  };

  const handleStartMatch = () => {
    const t1NameFinal = team1Name.trim();
    const t2NameFinal = team2Name.trim();
    const parsedOvers = Number(totalOvers) || 20;
    const parsedSquadSize = Number(squadSize) || 11;

    // Format playing XI arrays for both teams preserving linked playerId
    const formattedTeam1XI = team1Players.slice(0, parsedSquadSize).map((p, idx) => ({
      id: p.id || `tm1_p_${idx}_${Date.now()}`,
      playerId: p.playerId || `GUEST_${Date.now()}_${idx}`,
      name: p.name.trim(),
      username: p.username || null,
      isGuest: p.isGuest !== undefined ? p.isGuest : true,
      role: idx === 0 ? 'Batter' : idx === 1 ? 'Batter' : idx === parsedSquadSize - 1 ? 'Bowler' : 'All-rounder'
    }));

    const formattedTeam2XI = team2Players.slice(0, parsedSquadSize).map((p, idx) => ({
      id: p.id || `tm2_p_${idx}_${Date.now()}`,
      playerId: p.playerId || `GUEST_${Date.now()}_${idx}`,
      name: p.name.trim(),
      username: p.username || null,
      isGuest: p.isGuest !== undefined ? p.isGuest : true,
      role: idx === 0 ? 'Batter' : idx === 1 ? 'Batter' : idx === parsedSquadSize - 1 ? 'Bowler' : 'All-rounder'
    }));

    // Determine Batting Team vs Bowling Team based on Toss
    const isTeam1Batting =
      (tossWinner === 'Team 1' && tossDecision === 'bat') ||
      (tossWinner === 'Team 2' && tossDecision === 'bowl');

    const battingTeamObj = isTeam1Batting
      ? { name: t1NameFinal, players: formattedTeam1XI }
      : { name: t2NameFinal, players: formattedTeam2XI };

    const bowlingTeamObj = isTeam1Batting
      ? { name: t2NameFinal, players: formattedTeam2XI }
      : { name: t1NameFinal, players: formattedTeam1XI };

    // Initial Innings 1 State
    const formattedBattingCard = battingTeamObj.players.map((p, i) => ({
      id: p.id,
      playerId: p.playerId,
      name: p.name,
      username: p.username,
      isGuest: p.isGuest,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      sr: 0,
      isOut: false,
      howOut: i < 2 ? 'Not Out' : 'yet to bat'
    }));

    const formattedBowlingCard = bowlingTeamObj.players.map((p) => ({
      id: p.id,
      playerId: p.playerId,
      name: p.name,
      username: p.username,
      isGuest: p.isGuest,
      overs: 0,
      maidens: 0,
      runs: 0,
      wickets: 0,
      economy: 0
    }));

    const initialInnings = {
      inningsNumber: 1,
      battingTeam: battingTeamObj.name,
      bowlingTeam: bowlingTeamObj.name,
      totalRuns: 0,
      totalWickets: 0,
      oversBowled: '0.0',
      currentBall: 0,
      strikerId: battingTeamObj.players[0].playerId || battingTeamObj.players[0].id,
      nonStrikerId: battingTeamObj.players[1].playerId || battingTeamObj.players[1].id,
      currentBowlerId: bowlingTeamObj.players[bowlingTeamObj.players.length - 1].playerId || bowlingTeamObj.players[bowlingTeamObj.players.length - 1].id,
      isCompleted: false,
      extras: { wides: 0, noballs: 0, byes: 0, legbyes: 0, penalty: 0 },
      overs: [],
      fallOfWickets: [],
      battingCard: formattedBattingCard,
      batterStats: formattedBattingCard,
      bowlingCard: formattedBowlingCard,
      bowlerStats: formattedBowlingCard,
      oversHistory: []
    };

    const newMatch = {
      id: `match_${Date.now()}`,
      status: 'live',
      date: new Date().toISOString().split('T')[0],
      venue: venue.trim() || 'Ground Stadium',
      totalOvers: parsedOvers,
      squadSize: parsedSquadSize,
      teamA: { name: t1NameFinal, players: formattedTeam1XI, playingXI: formattedTeam1XI },
      teamB: { name: t2NameFinal, players: formattedTeam2XI, playingXI: formattedTeam2XI },
      toss: { winner: tossWinner === 'Team 1' ? t1NameFinal : t2NameFinal, decision: tossDecision },
      rules,
      currentInningsIndex: 1,
      innings: [initialInnings],
      scheduledMatchId: initialConfig?.id || null
    };

    onMatchCreated(newMatch);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-2xl my-8 glass-panel p-6 sm:p-8 rounded-3xl border border-yellow-500/40 space-y-6 shadow-2xl">
        {/* Top Header & Wizard Step Indicator */}
        <div className="flex items-center justify-between border-b border-emerald-800 pb-4">
          <div className="flex items-center space-x-3">
            <button
              onClick={onCancel}
              className="p-2 rounded-xl bg-emerald-950 text-emerald-400 hover:text-white border border-emerald-800 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white font-heading">
                Match Setup & Toss Control
              </h2>
              <p className="text-xs text-emerald-300">
                Step {step} of 3 — {step === 1 ? 'Configure Teams' : step === 2 ? 'Squad & Player Search' : 'Toss & Rules'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-1.5">
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                className={`w-3 h-3 rounded-full transition-all ${
                  step === s
                    ? 'bg-yellow-400 scale-125 shadow-lg'
                    : step > s
                    ? 'bg-emerald-500'
                    : 'bg-emerald-900 border border-emerald-700'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Validation Error Banner */}
        {validationError && (
          <div className="p-3.5 rounded-xl bg-red-950/90 border border-red-500/50 text-red-200 text-xs font-semibold flex items-center space-x-2 animate-shake">
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
            <span>{validationError}</span>
          </div>
        )}

        {/* STEP 1: Teams & Match Format Config */}
        {step === 1 && (
          <div className="space-y-5 animate-fade-in">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-emerald-200 mb-1">
                  Team 1 Name <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Enter Team 1 Name"
                  value={team1Name}
                  onChange={(e) => setTeam1Name(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-emerald-950 border border-emerald-700 text-white font-bold text-xs focus:outline-none focus:border-yellow-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-emerald-200 mb-1">
                  Team 2 Name <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Enter Team 2 Name"
                  value={team2Name}
                  onChange={(e) => setTeam2Name(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-emerald-950 border border-emerald-700 text-white font-bold text-xs focus:outline-none focus:border-yellow-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-emerald-200 mb-1">
                  Total Overs (Customisable)
                </label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={totalOvers}
                  onChange={(e) => setTotalOvers(e.target.value)}
                  placeholder="Enter overs count"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-emerald-950 border border-emerald-700 text-yellow-400 font-bold text-xs focus:outline-none focus:border-yellow-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-emerald-200 mb-1">
                  Players Per Team (Customisable)
                </label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={squadSize}
                  onChange={(e) => handleSquadSizeChange(e.target.value)}
                  placeholder="Enter players count"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-emerald-950 border border-emerald-700 text-yellow-400 font-bold text-xs focus:outline-none focus:border-yellow-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-emerald-200 mb-1">
                Venue / Stadium Name
              </label>
              <input
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="Stadium / Ground Name"
                className="w-full px-3.5 py-2.5 rounded-xl bg-emerald-950 border border-emerald-700 text-white text-xs focus:outline-none focus:border-yellow-400"
              />
            </div>

            <div className="flex space-x-3 pt-2">
              <button
                onClick={onCancel}
                className="w-1/3 py-3 rounded-xl bg-emerald-900/60 text-emerald-200 font-semibold text-xs border border-emerald-700/50"
              >
                Cancel
              </button>
              <button
                onClick={handleGoToStep2}
                className="w-2/3 py-3 rounded-xl bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-600 text-emerald-950 font-extrabold text-xs shadow-lg cursor-pointer"
              >
                Next: Squad Selection →
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Search-and-Select Player Squad Setup */}
        {step === 2 && (
          <div className="glass-panel p-6 rounded-2xl border border-yellow-500/30 space-y-6 animate-fade-in">
            <h3 className="text-lg font-bold text-white font-heading flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <UserPlus className="w-5 h-5 text-yellow-400" />
                <span>Search & Add Squad Players ({squadSize} Per Team)</span>
              </div>
              <span className="text-[11px] text-emerald-400 font-sans font-normal">
                Type name, @username, or Player ID
              </span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs">
              {/* Team 1 Squad Selection */}
              <div className="glass-card p-4 rounded-xl border border-emerald-700/60 space-y-3">
                <div className="font-bold text-yellow-400 text-sm border-b border-emerald-800 pb-1 flex justify-between items-center">
                  <span>{team1Name.trim()} Roster</span>
                  <span className="text-red-400 text-[10px]">*</span>
                </div>
                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {team1Players.map((p, idx) => (
                    <div key={idx} className="flex items-center space-x-2">
                      <span className="w-5 text-emerald-400 font-bold text-right text-xs">{idx + 1}.</span>
                      <PlayerSearchInput
                        playerIndex={idx}
                        player={p}
                        currentSquad={team1Players}
                        onSelectPlayer={(updatedP) => {
                          const updated = [...team1Players];
                          updated[idx] = updatedP;
                          setTeam1Players(updated);
                          setValidationError('');
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Team 2 Squad Selection */}
              <div className="glass-card p-4 rounded-xl border border-emerald-700/60 space-y-3">
                <div className="font-bold text-yellow-400 text-sm border-b border-emerald-800 pb-1 flex justify-between items-center">
                  <span>{team2Name.trim()} Roster</span>
                  <span className="text-red-400 text-[10px]">*</span>
                </div>
                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {team2Players.map((p, idx) => (
                    <div key={idx} className="flex items-center space-x-2">
                      <span className="w-5 text-emerald-400 font-bold text-right text-xs">{idx + 1}.</span>
                      <PlayerSearchInput
                        playerIndex={idx}
                        player={p}
                        currentSquad={team2Players}
                        onSelectPlayer={(updatedP) => {
                          const updated = [...team2Players];
                          updated[idx] = updatedP;
                          setTeam2Players(updated);
                          setValidationError('');
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex space-x-3">
              <button
                onClick={() => {
                  setValidationError('');
                  setStep(1);
                }}
                className="w-1/3 py-3 rounded-xl bg-emerald-900/60 text-emerald-200 font-semibold text-xs border border-emerald-700/50"
              >
                Back
              </button>
              <button
                onClick={handleGoToStep3}
                className="w-2/3 py-3 rounded-xl bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-600 text-emerald-950 font-extrabold text-xs shadow-lg cursor-pointer"
              >
                Next: Toss & Rules →
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Toss Coin Flip & Confirm */}
        {step === 3 && (
          <div className="space-y-6 animate-fade-in">
            <div className="glass-card p-6 rounded-2xl border border-yellow-500/30 text-center space-y-4">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-yellow-400/10 border border-yellow-400/30 text-yellow-400 text-xs font-semibold">
                <Coins className="w-3.5 h-3.5" />
                <span>OFFICIAL TOSS</span>
              </div>

              <div className="py-2">
                <div
                  className={`w-20 h-20 mx-auto rounded-full bg-gradient-to-tr from-yellow-400 to-amber-500 text-emerald-950 font-black text-2xl flex items-center justify-center shadow-2xl border-4 border-yellow-300 transition-all ${
                    isFlipping ? 'animate-spin scale-110' : ''
                  }`}
                >
                  🪙
                </div>
              </div>

              <button
                onClick={handleFlipCoin}
                disabled={isFlipping}
                className="px-6 py-2.5 rounded-xl bg-yellow-400 text-emerald-950 font-bold text-xs hover:bg-yellow-300 transition-all shadow-md cursor-pointer disabled:opacity-50"
              >
                {isFlipping ? 'Flipping Coin...' : 'Flip Coin for Toss'}
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-xs text-left">
                <div>
                  <label className="block text-emerald-200 font-semibold mb-1">Toss Winner</label>
                  <select
                    value={tossWinner}
                    onChange={(e) => setTossWinner(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-emerald-950 border border-emerald-700 text-white font-bold"
                  >
                    <option value="Team 1">{team1Name}</option>
                    <option value="Team 2">{team2Name}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-emerald-200 font-semibold mb-1">Decision</label>
                  <select
                    value={tossDecision}
                    onChange={(e) => setTossDecision(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-emerald-950 border border-emerald-700 text-yellow-400 font-bold"
                  >
                    <option value="bat">Elected to BAT first</option>
                    <option value="bowl">Elected to BOWL first</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex space-x-3">
              <button
                onClick={() => {
                  setValidationError('');
                  setStep(2);
                }}
                className="w-1/3 py-3 rounded-xl bg-emerald-900/60 text-emerald-200 font-semibold text-xs border border-emerald-700/50"
              >
                Back
              </button>
              <button
                onClick={handleStartMatch}
                className="w-2/3 py-3 rounded-xl bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-600 text-emerald-950 font-extrabold text-xs shadow-xl flex items-center justify-center space-x-2 cursor-pointer hover:brightness-110"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Start Live Scoring Desk Now</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
