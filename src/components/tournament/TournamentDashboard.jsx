import React, { useState, useEffect } from 'react';
import { Trophy, Plus, Calendar, Shield, Users, Play, XCircle, Settings, PlusCircle, CheckCircle, Edit3, Trash2, RotateCcw } from 'lucide-react';
import { saveTournament } from '../../services/storage';

export const TournamentDashboard = ({
  tournaments = [],
  selectedTournamentId,
  onSelectTournament,
  onCreateNew,
  onUpdateTournament,
  onStartMatchForTournament
}) => {
  const [selectedTrnId, setSelectedTrnId] = useState(
    selectedTournamentId || tournaments[0]?.id || null
  );

  useEffect(() => {
    if (selectedTournamentId) {
      setSelectedTrnId(selectedTournamentId);
    }
  }, [selectedTournamentId]);

  // Add Team Modal State
  const [showAddTeamModal, setShowAddTeamModal] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');

  // Edit Team Name State
  const [editingTeam, setEditingTeam] = useState(null); // { id, name }
  const [editTeamNameValue, setEditTeamNameValue] = useState('');

  // Customise Format Modal State
  const [showCustomiseModal, setShowCustomiseModal] = useState(false);
  const [editFormat, setEditFormat] = useState('League+Playoffs');
  const [editOvers, setEditOvers] = useState('20');
  const [editVenue, setEditVenue] = useState('');
  const [editWinPoints, setEditWinPoints] = useState('2');

  // Cancel Modal State
  const [showCancelModal, setShowCancelModal] = useState(false);

  const selectedTrn = tournaments.find((t) => t.id === selectedTrnId) || tournaments[0];

  // Helper to persist tournament updates
  const updateCurrentTrn = (updatedTrn) => {
    saveTournament(updatedTrn);
    if (onUpdateTournament) onUpdateTournament(updatedTrn);
  };

  // 1. Start Tournament Handler
  const handleStartTournament = () => {
    if (!selectedTrn) return;
    const updated = {
      ...selectedTrn,
      status: 'active'
    };
    updateCurrentTrn(updated);
  };

  // 2. Cancel Tournament Handler
  const handleCancelTournament = () => {
    if (!selectedTrn) return;
    const updated = {
      ...selectedTrn,
      status: 'cancelled',
      cancellationNote: 'Tournament Cancelled by Host'
    };
    updateCurrentTrn(updated);
    setShowCancelModal(false);
  };

  // 3. Restore Cancelled Tournament Handler
  const handleRestoreTournament = () => {
    if (!selectedTrn) return;
    const updated = {
      ...selectedTrn,
      status: 'active',
      cancellationNote: null
    };
    updateCurrentTrn(updated);
  };

  // 4. Add Team to Existing Tournament Handler
  const handleAddTeamSubmit = (e) => {
    e.preventDefault();
    if (!newTeamName.trim() || !selectedTrn) return;

    const tName = newTeamName.trim();
    const newTeamObj = {
      id: `tm_trn_${Date.now()}`,
      name: tName,
      code: tName.substring(0, 3).toUpperCase(),
      logo: '🏏'
    };

    const updatedTeams = [...(selectedTrn.teams || []), newTeamObj];

    // Append to points table
    const updatedPointsTable = [
      ...(selectedTrn.pointsTable || []),
      {
        teamId: newTeamObj.id,
        teamName: tName,
        played: 0,
        won: 0,
        lost: 0,
        tied: 0,
        nrr: '+0.000',
        points: 0
      }
    ];

    // Generate new fixtures involving the new team
    const existingTeams = selectedTrn.teams || [];
    const newFixtures = [...(selectedTrn.fixtures || [])];

    existingTeams.forEach((existingTeam) => {
      newFixtures.push({
        id: `fix_add_${Date.now()}_${Math.random()}`,
        matchNumber: newFixtures.length + 1,
        teamA: existingTeam.name,
        teamB: tName,
        venue: selectedTrn.venue || 'Ground Venue',
        status: 'upcoming',
        winner: null
      });
    });

    const updatedTrn = {
      ...selectedTrn,
      teams: updatedTeams,
      pointsTable: updatedPointsTable,
      fixtures: newFixtures
    };

    updateCurrentTrn(updatedTrn);
    setNewTeamName('');
    setShowAddTeamModal(false);
  };

  // 5. Edit Team Name Handler
  const handleSaveEditTeam = (e) => {
    e.preventDefault();
    if (!editingTeam || !editTeamNameValue.trim() || !selectedTrn) return;

    const oldName = editingTeam.name;
    const newName = editTeamNameValue.trim();

    const updatedTeams = (selectedTrn.teams || []).map((t) =>
      t.id === editingTeam.id
        ? { ...t, name: newName, code: newName.substring(0, 3).toUpperCase() }
        : t
    );

    const updatedPointsTable = (selectedTrn.pointsTable || []).map((pt) =>
      pt.teamId === editingTeam.id ? { ...pt, teamName: newName } : pt
    );

    const updatedFixtures = (selectedTrn.fixtures || []).map((fix) => ({
      ...fix,
      teamA: fix.teamA === oldName ? newName : fix.teamA,
      teamB: fix.teamB === oldName ? newName : fix.teamB
    }));

    const updatedTrn = {
      ...selectedTrn,
      teams: updatedTeams,
      pointsTable: updatedPointsTable,
      fixtures: updatedFixtures
    };

    updateCurrentTrn(updatedTrn);
    setEditingTeam(null);
    setEditTeamNameValue('');
  };

  // 6. Remove Team Handler
  const handleRemoveTeam = (teamObj) => {
    if (!selectedTrn || !teamObj) return;

    if (
      !window.confirm(
        `Are you sure you want to remove "${teamObj.teamName || teamObj.name}" from this tournament?`
      )
    ) {
      return;
    }

    const targetId = teamObj.teamId || teamObj.id;
    const targetName = teamObj.teamName || teamObj.name;

    const updatedTeams = (selectedTrn.teams || []).filter((t) => t.id !== targetId);
    const updatedPointsTable = (selectedTrn.pointsTable || []).filter(
      (pt) => pt.teamId !== targetId && pt.teamName !== targetName
    );
    const updatedFixtures = (selectedTrn.fixtures || []).filter(
      (fix) => fix.teamA !== targetName && fix.teamB !== targetName
    );

    const updatedTrn = {
      ...selectedTrn,
      teams: updatedTeams,
      pointsTable: updatedPointsTable,
      fixtures: updatedFixtures
    };

    updateCurrentTrn(updatedTrn);
  };

  // 7. Customise Format & Rules Submit Handler
  const handleCustomiseFormatSubmit = (e) => {
    e.preventDefault();
    if (!selectedTrn) return;

    const parsedOvers = Number(editOvers) || 20;

    const updatedTrn = {
      ...selectedTrn,
      format: editFormat,
      totalOvers: parsedOvers,
      matchType: `${parsedOvers} Overs`,
      venue: editVenue.trim() || selectedTrn.venue,
      winPoints: Number(editWinPoints) || 2
    };

    updateCurrentTrn(updatedTrn);
    setShowCustomiseModal(false);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 glass-panel p-5 rounded-2xl border border-yellow-500/30">
        <div>
          <h2 className="text-2xl font-extrabold text-white font-heading flex items-center space-x-2">
            <Trophy className="w-6 h-6 text-yellow-400" />
            <span>CRICDRIVE TOURNAMENT HOST</span>
          </h2>
          <p className="text-xs text-emerald-300">Host, organise format, start fixtures & track standings</p>
        </div>

        <button
          onClick={onCreateNew}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-yellow-400 to-amber-500 text-emerald-950 font-bold text-xs shadow-lg hover:brightness-110 transition-all cursor-pointer flex items-center space-x-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Host New Tournament</span>
        </button>
      </div>

      {/* Tournament Selector Bar */}
      <div className="flex items-center space-x-3 overflow-x-auto pb-1">
        {tournaments.map((trn) => (
          <div
            key={trn.id}
            onClick={() => setSelectedTrnId(trn.id)}
            className={`p-4 rounded-xl border cursor-pointer min-w-[220px] transition-all ${
              selectedTrn?.id === trn.id
                ? 'glass-card-gold border-yellow-400 shadow-xl'
                : 'glass-card border-emerald-800 hover:border-emerald-600'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <span className="text-xl">🏆</span>
                <div>
                  <div className="font-bold text-white text-xs truncate max-w-[120px]">{trn.name}</div>
                  <div className="text-[10px] text-yellow-400 font-semibold">{trn.format} • {trn.matchType}</div>
                </div>
              </div>

              <span
                className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                  trn.status === 'active'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : trn.status === 'cancelled'
                    ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                    : 'bg-yellow-400/20 text-yellow-400 border border-yellow-400/40'
                }`}
              >
                {trn.status || 'Upcoming'}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Selected Tournament Detail Dashboard */}
      {selectedTrn && (
        <div className="space-y-6 animate-fade-in">
          {/* Tournament Control Toolbar (Start, Add Team, Customise Format, Cancel) */}
          <div className="glass-panel p-4 rounded-2xl border border-yellow-500/30 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center space-x-2">
              <span className="font-bold text-white text-base">{selectedTrn.name}</span>
              <span className="px-2 py-0.5 rounded bg-yellow-400/20 text-yellow-400 font-semibold text-[10px]">
                {selectedTrn.totalOvers} Overs • {selectedTrn.format}
              </span>
            </div>

            <div className="flex items-center space-x-2">
              {/* START TOURNAMENT BUTTON */}
              {selectedTrn.status !== 'active' && selectedTrn.status !== 'cancelled' && (
                <button
                  onClick={handleStartTournament}
                  className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-yellow-400 to-amber-500 text-emerald-950 font-extrabold flex items-center space-x-1 shadow hover:brightness-110 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Start Tournament</span>
                </button>
              )}

              {/* RESTORE CANCELLED TOURNAMENT BUTTON */}
              {selectedTrn.status === 'cancelled' && (
                <button
                  onClick={handleRestoreTournament}
                  className="px-3 py-1.5 rounded-lg bg-yellow-400 text-emerald-950 font-extrabold flex items-center space-x-1 shadow hover:brightness-110 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restore Tournament</span>
                </button>
              )}

              {/* ADD TEAM BUTTON */}
              <button
                onClick={() => setShowAddTeamModal(true)}
                className="px-3 py-1.5 rounded-lg bg-emerald-800/80 text-emerald-200 border border-emerald-600 hover:bg-emerald-700 hover:text-white font-bold flex items-center space-x-1 cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Add Team</span>
              </button>

              {/* CUSTOMISE FORMAT BUTTON */}
              <button
                onClick={() => {
                  setEditFormat(selectedTrn.format || 'League+Playoffs');
                  setEditOvers(String(selectedTrn.totalOvers || 20));
                  setEditVenue(selectedTrn.venue || '');
                  setEditWinPoints(String(selectedTrn.winPoints || 2));
                  setShowCustomiseModal(true);
                }}
                className="px-3 py-1.5 rounded-lg bg-yellow-400/20 text-yellow-400 border border-yellow-400/40 hover:bg-yellow-400 hover:text-emerald-950 font-bold flex items-center space-x-1 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Customise Format</span>
              </button>

              {/* CANCEL TOURNAMENT BUTTON */}
              {selectedTrn.status !== 'cancelled' && (
                <button
                  onClick={() => setShowCancelModal(true)}
                  className="px-3 py-1.5 rounded-lg bg-red-950/80 text-red-300 border border-red-500/40 hover:bg-red-900 font-bold flex items-center space-x-1 cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Cancel Tournament</span>
                </button>
              )}
            </div>
          </div>

          {/* Cancellation Notice Banner with Restore Action Button */}
          {selectedTrn.status === 'cancelled' && (
            <div className="p-4 rounded-2xl bg-red-950/80 border border-red-500/50 text-red-200 text-xs font-bold flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="space-y-0.5 text-center sm:text-left">
                <span className="text-base font-extrabold text-red-400">🚫 TOURNAMENT CANCELLED BY ACCIDENT?</span>
                <p className="text-[11px] text-red-300">
                  This tournament was cancelled. You can restore it anytime to resume fixtures.
                </p>
              </div>

              <button
                onClick={handleRestoreTournament}
                className="px-4 py-2 rounded-xl bg-yellow-400 text-emerald-950 font-extrabold shadow flex items-center space-x-1.5 hover:bg-yellow-300 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restore Tournament</span>
              </button>
            </div>
          )}

          {/* Points Table Standings with Edit & Remove Team Actions */}
          <div className="glass-panel p-6 rounded-2xl border border-yellow-500/30 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-emerald-800">
              <h3 className="text-lg font-bold text-white font-heading flex items-center space-x-2">
                <Shield className="w-5 h-5 text-yellow-400" />
                <span>Points Table Standings ({selectedTrn.teams?.length || 0} Teams)</span>
              </h3>
              <span className="text-xs text-emerald-400 font-mono">Format: {selectedTrn.format}</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-emerald-400 border-b border-emerald-800 uppercase font-semibold">
                    <th className="py-2">Team Name</th>
                    <th className="py-2 text-center">P</th>
                    <th className="py-2 text-center">W</th>
                    <th className="py-2 text-center">L</th>
                    <th className="py-2 text-center">T</th>
                    <th className="py-2 text-right">NRR</th>
                    <th className="py-2 text-right">PTS</th>
                    <th className="py-2 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-900/50">
                  {selectedTrn.pointsTable?.map((row, idx) => {
                    const teamObj = selectedTrn.teams?.find(
                      (t) => t.id === row.teamId || t.name === row.teamName
                    );

                    return (
                      <tr key={idx} className="text-white hover:bg-emerald-900/20">
                        <td className="py-3 font-bold flex items-center space-x-2">
                          <span className="text-yellow-400 font-mono font-bold">#{idx + 1}</span>
                          <span>{row.teamName}</span>
                        </td>
                        <td className="py-3 text-center">{row.played}</td>
                        <td className="py-3 text-center text-emerald-400 font-bold">{row.won}</td>
                        <td className="py-3 text-center text-red-400">{row.lost}</td>
                        <td className="py-3 text-center">{row.tied}</td>
                        <td className="py-3 text-right font-mono text-emerald-300">{row.nrr}</td>
                        <td className="py-3 text-right font-extrabold text-yellow-400 text-base">
                          {row.points}
                        </td>
                        <td className="py-3 text-center">
                          <div className="flex items-center justify-center space-x-1">
                            {/* EDIT TEAM NAME BUTTON */}
                            {teamObj && (
                              <button
                                onClick={() => {
                                  setEditingTeam(teamObj);
                                  setEditTeamNameValue(teamObj.name);
                                }}
                                className="p-1 rounded bg-emerald-800/80 text-emerald-300 hover:text-white hover:bg-emerald-700 cursor-pointer"
                                title="Edit Team Name"
                              >
                                <Edit3 className="w-3 h-3" />
                              </button>
                            )}

                            {/* REMOVE TEAM BUTTON */}
                            <button
                              onClick={() => handleRemoveTeam(row)}
                              className="p-1 rounded bg-red-950/80 text-red-300 hover:text-white hover:bg-red-800 cursor-pointer"
                              title="Remove Team from Tournament"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Tournament Fixtures & Schedule with Completed status & Rematch option */}
          {selectedTrn.fixtures && selectedTrn.fixtures.length > 0 && (
            <div className="glass-panel p-6 rounded-2xl border border-emerald-700/60 space-y-4">
              <h3 className="text-lg font-bold text-white font-heading flex items-center space-x-2">
                <Calendar className="w-5 h-5 text-yellow-400" />
                <span>Tournament Fixtures & Schedule</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {selectedTrn.fixtures.map((fix, idx) => {
                  const isFixCompleted = fix.status === 'completed';

                  return (
                    <div
                      key={fix.id || idx}
                      className="glass-card p-3 rounded-xl border border-emerald-800 space-y-1.5 flex justify-between items-center"
                    >
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="text-[10px] text-yellow-400 font-bold uppercase">
                            Match #{fix.matchNumber || idx + 1}
                          </span>
                          {isFixCompleted && (
                            <span className="px-2 py-0.5 rounded bg-emerald-800/90 text-emerald-200 text-[9px] font-bold uppercase">
                              COMPLETED
                            </span>
                          )}
                        </div>

                        <div className="font-bold text-white text-sm">
                          {fix.teamA} <span className="text-emerald-400 font-normal">vs</span>{' '}
                          {fix.teamB}
                        </div>

                        <div className="text-[10px] text-emerald-300">
                          📍 {fix.venue || selectedTrn.venue}
                        </div>

                        {/* Display Winner if match completed */}
                        {isFixCompleted && fix.winner && (
                          <div className="text-[11px] text-yellow-400 font-bold mt-1">
                            🏆 {fix.winner}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col items-end space-y-1">
                        {/* REMATCH BUTTON FOR COMPLETED TOURNAMENT MATCH */}
                        {isFixCompleted ? (
                          <button
                            onClick={() => {
                              if (onStartMatchForTournament) {
                                onStartMatchForTournament({
                                  teamA: fix.teamA,
                                  teamB: fix.teamB,
                                  totalOvers: selectedTrn.totalOvers,
                                  venue: fix.venue || selectedTrn.venue
                                });
                              }
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-yellow-400/20 text-yellow-400 border border-yellow-400/40 hover:bg-yellow-400 hover:text-emerald-950 font-bold text-[11px] cursor-pointer transition-all flex items-center space-x-1"
                            title="Play a Rematch between these 2 teams"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Rematch</span>
                          </button>
                        ) : selectedTrn.status === 'active' ? (
                          <button
                            onClick={() => {
                              if (onStartMatchForTournament) {
                                onStartMatchForTournament({
                                  teamA: fix.teamA,
                                  teamB: fix.teamB,
                                  totalOvers: selectedTrn.totalOvers,
                                  venue: fix.venue || selectedTrn.venue,
                                  fixtureId: fix.id,
                                  tournamentId: selectedTrn.id
                                });
                              }
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-yellow-400 text-emerald-950 font-extrabold text-[11px] hover:bg-yellow-300 cursor-pointer shadow"
                          >
                            Score Match
                          </button>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-yellow-400/20 text-yellow-400 text-[10px] font-semibold">
                            UPCOMING
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: ADD TEAM TO TOURNAMENT */}
      {showAddTeamModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-sm p-5 glass-panel rounded-2xl border border-yellow-500/40 space-y-4">
            <h3 className="text-base font-bold text-white font-heading">
              Add Team to {selectedTrn?.name}
            </h3>
            <form onSubmit={handleAddTeamSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-emerald-200 font-semibold mb-1">New Team Name</label>
                <input
                  type="text"
                  required
                  placeholder="Enter Team Name"
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-emerald-950 border border-emerald-700 text-white font-bold placeholder-emerald-600 focus:outline-none focus:border-yellow-400"
                />
              </div>

              <div className="flex space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddTeamModal(false)}
                  className="w-1/2 py-2.5 rounded-xl bg-emerald-900 text-emerald-200 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2.5 rounded-xl bg-yellow-400 text-emerald-950 font-bold shadow"
                >
                  Add Team
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT TEAM NAME */}
      {editingTeam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-sm p-5 glass-panel rounded-2xl border border-yellow-500/40 space-y-4">
            <h3 className="text-base font-bold text-white font-heading">
              Edit Team Name: {editingTeam.name}
            </h3>
            <form onSubmit={handleSaveEditTeam} className="space-y-3 text-xs">
              <div>
                <label className="block text-emerald-200 font-semibold mb-1">
                  Updated Team Name
                </label>
                <input
                  type="text"
                  required
                  value={editTeamNameValue}
                  onChange={(e) => setEditTeamNameValue(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-emerald-950 border border-emerald-700 text-white font-bold placeholder-emerald-600 focus:outline-none focus:border-yellow-400"
                />
              </div>

              <div className="flex space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTeam(null)}
                  className="w-1/2 py-2.5 rounded-xl bg-emerald-900 text-emerald-200 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2.5 rounded-xl bg-yellow-400 text-emerald-950 font-bold shadow"
                >
                  Save Name
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: CUSTOMISE TOURNAMENT FORMAT & RULES */}
      {showCustomiseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-md p-6 glass-panel rounded-2xl border border-yellow-500/40 space-y-4 text-xs">
            <h3 className="text-lg font-bold text-white font-heading flex items-center space-x-2">
              <Settings className="w-5 h-5 text-yellow-400" />
              <span>Customise Tournament Format & Rules</span>
            </h3>

            <form onSubmit={handleCustomiseFormatSubmit} className="space-y-3">
              <div>
                <label className="block text-emerald-200 font-semibold mb-1">Format Type</label>
                <select
                  value={editFormat}
                  onChange={(e) => setEditFormat(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-emerald-950 border border-emerald-700 text-white font-bold"
                >
                  <option value="League+Playoffs">League + Playoffs (IPL Style)</option>
                  <option value="Knockout">Knockout (Single Elimination)</option>
                  <option value="Round Robin">Round Robin (League Only)</option>
                  <option value="GroupStage">Group Stage + Knockout</option>
                </select>
              </div>

              <div>
                <label className="block text-emerald-200 font-semibold mb-1">
                  Overs Per Match (Type custom number)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={editOvers}
                  onChange={(e) => setEditOvers(e.target.value)}
                  placeholder="Enter overs"
                  className="w-full px-3 py-2 rounded-xl bg-emerald-950 border border-emerald-700 text-white font-bold"
                />
              </div>

              <div>
                <label className="block text-emerald-200 font-semibold mb-1">Win Points</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={editWinPoints}
                  onChange={(e) => setEditWinPoints(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-emerald-950 border border-emerald-700 text-white font-bold"
                />
              </div>

              <div>
                <label className="block text-emerald-200 font-semibold mb-1">Primary Venue</label>
                <input
                  type="text"
                  value={editVenue}
                  onChange={(e) => setEditVenue(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-emerald-950 border border-emerald-700 text-white font-bold placeholder-emerald-600"
                />
              </div>

              <div className="flex space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCustomiseModal(false)}
                  className="w-1/2 py-2.5 rounded-xl bg-emerald-900 text-emerald-200 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2.5 rounded-xl bg-yellow-400 text-emerald-950 font-bold shadow"
                >
                  Save Customisation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: CANCEL TOURNAMENT CONFIRMATION */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-sm p-5 glass-panel rounded-2xl border border-red-500/40 text-center space-y-4">
            <h3 className="text-lg font-bold text-red-400 font-heading">Cancel Tournament?</h3>
            <p className="text-xs text-emerald-300">
              Are you sure you want to cancel <strong className="text-white">{selectedTrn?.name}</strong>?
              Standing data will be marked as cancelled. You can restore it anytime later.
            </p>

            <div className="flex space-x-2 pt-2">
              <button
                onClick={() => setShowCancelModal(false)}
                className="w-1/2 py-2.5 rounded-xl bg-emerald-900 text-emerald-200 font-semibold text-xs"
              >
                Go Back
              </button>
              <button
                onClick={handleCancelTournament}
                className="w-1/2 py-2.5 rounded-xl bg-red-600 text-white font-extrabold text-xs shadow"
              >
                Cancel Tournament
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
