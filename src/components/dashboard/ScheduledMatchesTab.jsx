import React, { useState } from 'react';
import { Calendar, Play, XCircle, PlusCircle, MapPin, Edit3 } from 'lucide-react';

export const ScheduledMatchesTab = ({
  matches,
  onStartScheduledMatch,
  onCancelScheduledMatch,
  onSaveScheduledMatch,
  onNotify
}) => {
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [editingMatch, setEditingMatch] = useState(null);

  // Form State - Starts clean for user input
  const [team1Name, setTeam1Name] = useState('');
  const [team2Name, setTeam2Name] = useState('');
  const [scheduledDate, setScheduledDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
  const [scheduledTime, setScheduledTime] = useState('16:00');
  const [scheduledDay, setScheduledDay] = useState(() => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return days[d.getDay()];
  });
  const [totalOvers, setTotalOvers] = useState(20);
  const [venue, setVenue] = useState('');

  const scheduledMatches = matches.filter((m) => m.status === 'scheduled');

  const handleOpenScheduleModal = (matchToEdit = null) => {
    if (matchToEdit) {
      setEditingMatch(matchToEdit);
      setTeam1Name(matchToEdit.teamA?.name || '');
      setTeam2Name(matchToEdit.teamB?.name || '');
      setScheduledDate(matchToEdit.scheduledDate || new Date().toISOString().split('T')[0]);
      setScheduledTime(matchToEdit.scheduledTime || '16:00');
      setScheduledDay(matchToEdit.scheduledDay || 'Friday');
      setTotalOvers(matchToEdit.totalOvers || 20);
      setVenue(matchToEdit.venue || '');
    } else {
      setEditingMatch(null);
      setTeam1Name('');
      setTeam2Name('');
      const d = new Date();
      d.setDate(d.getDate() + 1);
      setScheduledDate(d.toISOString().split('T')[0]);
      setScheduledTime('16:00');
      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      setScheduledDay(days[d.getDay()]);
      setTotalOvers(20);
      setVenue('');
    }
    setShowScheduleModal(true);
  };

  const handleDateChange = (e) => {
    const selected = e.target.value;
    setScheduledDate(selected);
    if (selected) {
      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const dt = new Date(selected);
      if (!isNaN(dt.getTime())) {
        setScheduledDay(days[dt.getDay()]);
      }
    }
  };

  const handleConfirmSchedule = () => {
    if (!team1Name.trim() || !team2Name.trim()) {
      alert('Please enter names for both Team A and Team B.');
      return;
    }

    const t1 = team1Name.trim();
    const t2 = team2Name.trim();
    const parsedOvers = Math.max(1, Math.min(100, Number(totalOvers) || 20));

    const formattedMatch = {
      id: editingMatch ? editingMatch.id : `sch_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      status: 'scheduled',
      scheduledDate,
      scheduledTime,
      scheduledDay,
      totalOvers: parsedOvers,
      venue: venue.trim() || 'Ground Venue',
      teamA: {
        id: editingMatch?.teamA?.id || 'tm_a',
        name: t1,
        code: t1.substring(0, 3).toUpperCase(),
        playingXI: editingMatch?.teamA?.playingXI || []
      },
      teamB: {
        id: editingMatch?.teamB?.id || 'tm_b',
        name: t2,
        code: t2.substring(0, 3).toUpperCase(),
        playingXI: editingMatch?.teamB?.playingXI || []
      },
      toss: {
        winner: t1,
        decision: 'bat'
      },
      innings: []
    };

    onSaveScheduledMatch(formattedMatch);
    setShowScheduleModal(false);
    if (onNotify) {
      onNotify('📅 Match Scheduled', `${t1} vs ${t2} scheduled for ${scheduledDay}, ${scheduledDate} at ${scheduledTime}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-yellow-500/30 relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6 shadow-2xl">
        <div className="absolute top-0 right-0 w-80 h-80 bg-yellow-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="space-y-2 text-center md:text-left z-10">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-yellow-400/10 border border-yellow-400/30 text-yellow-400 text-xs font-semibold">
            <Calendar className="w-3.5 h-3.5" />
            <span>SCHEDULED MATCHES DESK</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white font-heading tracking-wider">
            Schedule Matches in Advance
          </h1>
          <p className="text-emerald-300 text-sm max-w-xl">
            Customise team names, date, day, time, venue, and total overs. Click "Start Match Now" to proceed to full team setup, player selection, toss, and scoring!
          </p>
        </div>

        <button
          onClick={() => handleOpenScheduleModal(null)}
          className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-600 text-emerald-950 font-extrabold text-sm hover:brightness-110 transition-all shadow-xl flex items-center justify-center space-x-2 cursor-pointer z-10"
        >
          <PlusCircle className="w-5 h-5" />
          <span>Schedule New Match</span>
        </button>
      </div>

      {/* Scheduled Matches Grid */}
      {scheduledMatches.length === 0 ? (
        <div className="glass-card p-12 rounded-3xl border border-emerald-800 text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-yellow-400/10 text-yellow-400 flex items-center justify-center border border-yellow-400/30">
            <Calendar className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold text-white font-heading">No scheduled matches yet</h3>
          <p className="text-xs text-emerald-300 max-w-sm mx-auto">
            Schedule a match for a future date and time. You can start it anytime on or before time with complete player setup & toss!
          </p>
          <button
            onClick={() => handleOpenScheduleModal(null)}
            className="px-6 py-2.5 rounded-xl bg-yellow-400 text-emerald-950 font-bold text-xs hover:bg-yellow-300 transition-all cursor-pointer inline-flex items-center space-x-2"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Schedule Match Now</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {scheduledMatches.map((m) => (
            <div
              key={m.id}
              className="glass-card p-5 rounded-2xl border border-yellow-500/30 hover:border-yellow-400 transition-all space-y-4 shadow-xl relative overflow-hidden"
            >
              {/* Header Badge */}
              <div className="flex justify-between items-center text-xs">
                <span className="px-3 py-1 rounded-full bg-yellow-400 text-emerald-950 font-extrabold text-[10px] uppercase tracking-wider shadow">
                  📅 SCHEDULED FIXTURE
                </span>
                <button
                  onClick={() => handleOpenScheduleModal(m)}
                  className="text-xs text-yellow-400 hover:text-white font-bold underline flex items-center space-x-1 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Schedule</span>
                </button>
              </div>

              {/* Schedule Date & Day Box */}
              <div className="p-3.5 rounded-xl bg-emerald-950/80 border border-emerald-700/60 space-y-1 text-center">
                <div className="text-sm font-extrabold text-yellow-400 font-heading">
                  📅 {m.scheduledDay}, {m.scheduledDate} at {m.scheduledTime}
                </div>
                <div className="text-[11px] text-emerald-300 flex items-center justify-center space-x-3">
                  <span className="flex items-center space-x-1">
                    <MapPin className="w-3 h-3 text-emerald-400" />
                    <span>{m.venue || 'Stadium'}</span>
                  </span>
                  <span>•</span>
                  <span>{m.totalOvers} Overs</span>
                </div>
              </div>

              {/* Team Matchup (Clean Names) */}
              <div className="py-2 text-center space-y-1">
                <div className="text-xl font-extrabold text-white font-heading">
                  {m.teamA?.name} <span className="text-yellow-400">VS</span> {m.teamB?.name}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-2 pt-2 border-t border-emerald-800">
                <button
                  onClick={() => {
                    if (window.confirm('Are you sure you want to cancel this scheduled match?')) {
                      onCancelScheduledMatch(m.id);
                    }
                  }}
                  className="w-1/3 py-2.5 rounded-xl bg-red-950/80 text-red-300 border border-red-500/40 hover:bg-red-900 font-bold text-xs flex items-center justify-center space-x-1 cursor-pointer"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Cancel Match</span>
                </button>

                <button
                  onClick={() => onStartScheduledMatch(m)}
                  className="w-2/3 py-2.5 rounded-xl bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-500 text-emerald-950 font-extrabold text-xs shadow-lg hover:brightness-110 flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Start Match Now</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SCHEDULE MATCH MODAL */}
      {showScheduleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md p-6 glass-panel rounded-3xl border border-yellow-500/40 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="text-center space-y-1">
              <span className="px-3 py-1 rounded-full bg-yellow-400 text-emerald-950 font-extrabold text-[10px] uppercase">
                {editingMatch ? 'Edit Scheduled Match' : 'Schedule New Match'}
              </span>
              <h3 className="text-xl font-extrabold text-white font-heading">
                {editingMatch ? 'Update Match Schedule' : 'Schedule Match'}
              </h3>
              <p className="text-xs text-emerald-300">Enter custom team names, date, day, time, and overs.</p>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-emerald-200 font-semibold mb-1">Team A Name</label>
                  <input
                    type="text"
                    placeholder="Enter Team A Name"
                    value={team1Name}
                    onChange={(e) => setTeam1Name(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-emerald-950 border border-emerald-700 text-white font-bold text-xs focus:outline-none focus:border-yellow-400"
                  />
                </div>
                <div>
                  <label className="block text-emerald-200 font-semibold mb-1">Team B Name</label>
                  <input
                    type="text"
                    placeholder="Enter Team B Name"
                    value={team2Name}
                    onChange={(e) => setTeam2Name(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-emerald-950 border border-emerald-700 text-white font-bold text-xs focus:outline-none focus:border-yellow-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-emerald-200 font-semibold mb-1">Match Date</label>
                  <input
                    type="date"
                    value={scheduledDate}
                    onChange={handleDateChange}
                    className="w-full px-3 py-2.5 rounded-xl bg-emerald-950 border border-emerald-700 text-yellow-400 font-bold text-xs focus:outline-none focus:border-yellow-400"
                  />
                </div>
                <div>
                  <label className="block text-emerald-200 font-semibold mb-1">Match Day</label>
                  <input
                    type="text"
                    value={scheduledDay}
                    onChange={(e) => setScheduledDay(e.target.value)}
                    placeholder="Enter match day"
                    className="w-full px-3 py-2.5 rounded-xl bg-emerald-950 border border-emerald-700 text-white font-bold text-xs focus:outline-none focus:border-yellow-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-emerald-200 font-semibold mb-1">Match Time</label>
                  <input
                    type="time"
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-emerald-950 border border-emerald-700 text-yellow-400 font-bold text-xs focus:outline-none focus:border-yellow-400"
                  />
                </div>
                <div>
                  <label className="block text-emerald-200 font-semibold mb-1">Total Overs (Customisable)</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={totalOvers}
                    onChange={(e) => setTotalOvers(e.target.value)}
                    placeholder="Enter total overs"
                    className="w-full px-3 py-2.5 rounded-xl bg-emerald-950 border border-emerald-700 text-yellow-400 font-bold text-xs focus:outline-none focus:border-yellow-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-emerald-200 font-semibold mb-1">Venue / Stadium</label>
                <input
                  type="text"
                  placeholder="Enter Stadium / Ground Name"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-emerald-950 border border-emerald-700 text-white font-bold text-xs focus:outline-none focus:border-yellow-400"
                />
              </div>
            </div>

            <div className="flex space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setShowScheduleModal(false)}
                className="w-1/3 py-3 rounded-xl bg-emerald-900 text-emerald-200 font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmSchedule}
                className="w-2/3 py-3 rounded-xl bg-gradient-to-r from-yellow-400 to-amber-500 text-emerald-950 font-extrabold text-xs shadow-lg cursor-pointer"
              >
                {editingMatch ? 'Update Schedule' : 'Save Match Schedule'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
