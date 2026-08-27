import React, { useState } from 'react';
import { Trophy, X, CheckCircle } from 'lucide-react';
import { saveTournament } from '../../services/storage';

export const HostTournamentModal = ({ isOpen, onClose, onTournamentCreated }) => {
  const [name, setName] = useState('');
  const [format, setFormat] = useState('League+Playoffs'); // 'League+Playoffs' | 'Knockout' | 'Round Robin' | 'GroupStage'
  const [totalOvers, setTotalOvers] = useState('20');
  const [venue, setVenue] = useState('');
  const [teamsText, setTeamsText] = useState('');

  // Points System Customisation
  const [winPoints, setWinPoints] = useState('2');
  const [tiePoints, setTiePoints] = useState('1');
  const [lossPoints, setLossPoints] = useState('0');

  if (!isOpen) return null;

  const handleCreate = (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    const teamNames = teamsText.split(',').map(t => t.trim()).filter(Boolean);
    const finalTeams = teamNames.length > 0 ? teamNames : ['Team 1', 'Team 2', 'Team 3', 'Team 4'];

    const generatedTeams = finalTeams.map((tName, i) => ({
      id: `tm_trn_${i}_${Date.now()}`,
      name: tName,
      code: tName.substring(0, 3).toUpperCase(),
      logo: ['⚡', '🛡️', '🦁', '🦅', '🔥', '⚔️'][i % 6]
    }));

    // Generate Points table
    const pointsTable = generatedTeams.map(t => ({
      teamId: t.id,
      teamName: t.name,
      played: 0,
      won: 0,
      lost: 0,
      tied: 0,
      nrr: '+0.000',
      points: 0
    }));

    // Generate Initial Fixtures Schedule
    const fixtures = [];
    for (let i = 0; i < generatedTeams.length; i++) {
      for (let j = i + 1; j < generatedTeams.length; j++) {
        fixtures.push({
          id: `fix_${i}_${j}_${Date.now()}`,
          matchNumber: fixtures.length + 1,
          teamA: generatedTeams[i].name,
          teamB: generatedTeams[j].name,
          venue: venue.trim() || 'Ground Venue',
          status: 'upcoming',
          winner: null
        });
      }
    }

    const parsedOvers = Number(totalOvers) || 20;

    const newTournament = {
      id: `trn_${Date.now()}`,
      name: name.trim(),
      format,
      matchType: `${parsedOvers} Overs`,
      totalOvers: parsedOvers,
      venue: venue.trim() || 'Ground Venue',
      startDate: new Date().toISOString().split('T')[0],
      endDate: '2026-12-31',
      status: 'upcoming', // Starts in 'upcoming' / 'draft' mode so user can click "Start Tournament"
      winPoints: Number(winPoints) || 2,
      tiePoints: Number(tiePoints) || 1,
      lossPoints: Number(lossPoints) || 0,
      teams: generatedTeams,
      fixtures,
      pointsTable
    };

    saveTournament(newTournament);
    onTournamentCreated(newTournament);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-lg p-6 glass-panel rounded-2xl border border-yellow-500/40 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-emerald-400 hover:text-white p-1 rounded-full hover:bg-emerald-800/40"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-xl font-bold text-white font-heading flex items-center space-x-2">
          <Trophy className="w-6 h-6 text-yellow-400" />
          <span>Host & Customise Tournament</span>
        </h3>

        <form onSubmit={handleCreate} className="space-y-4 text-xs">
          {/* Tournament Name */}
          <div>
            <label className="block text-emerald-200 font-semibold mb-1">Tournament Name</label>
            <input
              type="text"
              required
              placeholder="Tournament Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-emerald-950/80 border border-emerald-700 text-white font-bold text-sm placeholder-emerald-600 focus:outline-none focus:border-yellow-400"
            />
          </div>

          {/* Tournament Format & Match Overs Customisation */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-emerald-200 font-semibold mb-1">Tournament Format</label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-emerald-950 border border-emerald-700 text-white font-bold"
              >
                <option value="League+Playoffs">League + Playoffs (IPL Style)</option>
                <option value="Knockout">Knockout (Single Elimination)</option>
                <option value="Round Robin">Round Robin (League Only)</option>
                <option value="GroupStage">Group Stage + Knockout</option>
              </select>
            </div>

            <div>
              <label className="block text-emerald-200 font-semibold mb-1">Match Overs (Type custom number)</label>
              <input
                type="text"
                inputMode="numeric"
                value={totalOvers}
                onChange={(e) => setTotalOvers(e.target.value)}
                placeholder="Enter overs"
                className="w-full px-3 py-2 rounded-xl bg-emerald-950 border border-emerald-700 text-white font-bold"
              />
            </div>
          </div>

          {/* Points System Customisation */}
          <div className="p-3 rounded-xl glass-card border border-emerald-700/60 space-y-2">
            <span className="font-bold text-yellow-400 uppercase tracking-wider block text-[11px]">
              Points System Customisation
            </span>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] text-emerald-300">Win Points</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={winPoints}
                  onChange={(e) => setWinPoints(e.target.value)}
                  className="w-full px-2 py-1.5 rounded bg-emerald-950 border border-emerald-700 text-white font-bold text-center"
                />
              </div>
              <div>
                <label className="block text-[10px] text-emerald-300">Tie Points</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={tiePoints}
                  onChange={(e) => setTiePoints(e.target.value)}
                  className="w-full px-2 py-1.5 rounded bg-emerald-950 border border-emerald-700 text-white font-bold text-center"
                />
              </div>
              <div>
                <label className="block text-[10px] text-emerald-300">Loss Points</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={lossPoints}
                  onChange={(e) => setLossPoints(e.target.value)}
                  className="w-full px-2 py-1.5 rounded bg-emerald-950 border border-emerald-700 text-white font-bold text-center"
                />
              </div>
            </div>
          </div>

          {/* Teams Entry */}
          <div>
            <label className="block text-emerald-200 font-semibold mb-1">Teams List (Comma separated)</label>
            <textarea
              rows={2}
              value={teamsText}
              onChange={(e) => setTeamsText(e.target.value)}
              placeholder="Team names separated by commas"
              className="w-full px-3 py-2 rounded-xl bg-emerald-950 border border-emerald-700 text-white placeholder-emerald-600"
            />
          </div>

          {/* Venue */}
          <div>
            <label className="block text-emerald-200 font-semibold mb-1">Primary Venue</label>
            <input
              type="text"
              placeholder="Stadium / Venue Name"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-emerald-950 border border-emerald-700 text-white placeholder-emerald-600"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3.5 mt-2 rounded-xl bg-gradient-to-r from-yellow-400 to-amber-500 text-emerald-950 font-bold text-sm shadow-lg hover:brightness-110 flex items-center justify-center space-x-1.5 cursor-pointer"
          >
            <CheckCircle className="w-5 h-5" />
            <span>Generate Tournament & Fixtures</span>
          </button>
        </form>
      </div>
    </div>
  );
};
