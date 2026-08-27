import React, { useState } from 'react';
import { Play, Trophy, Calendar, PlusCircle, CheckCircle, RefreshCw, Bookmark, Trash2, XCircle } from 'lucide-react';
import { getStoredSavedMatchIds, toggleSaveMatchId } from '../../services/storage';

export const MatchesTab = ({
  matches,
  tournaments,
  onSelectMatch,
  onSelectTournamentCard,
  onStartScoring,
  onHostTournament,
  onRematch,
  onDeleteMatch
}) => {
  const [filter, setFilter] = useState('ALL'); // 'ALL' | 'LIVE' | 'UPCOMING' | 'COMPLETED' | 'CANCELLED' | 'SAVED'
  const [savedMatchIds, setSavedMatchIds] = useState(() => {
    const rawIds = getStoredSavedMatchIds();
    return rawIds.filter((id) => matches.some((m) => m.id === id));
  });

  const handleToggleSave = (e, matchId) => {
    e.stopPropagation();
    toggleSaveMatchId(matchId);
    setSavedMatchIds(getStoredSavedMatchIds());
  };

  const liveMatches = matches.filter((m) => m.status === 'live');
  const cancelledMatches = matches.filter((m) => m.status === 'abandoned' || m.status === 'cancelled');
  const validSavedMatches = matches.filter((m) => savedMatchIds.includes(m.id) || m.isSaved);
  const upcomingTournaments = tournaments.filter((t) => t.status !== 'completed');

  const filteredMatches = matches.filter((m) => {
    if (filter === 'LIVE') return m.status === 'live';
    if (filter === 'UPCOMING') return m.status === 'scheduled' || m.status === 'upcoming';
    if (filter === 'COMPLETED') return m.status === 'completed';
    if (filter === 'CANCELLED') return m.status === 'abandoned' || m.status === 'cancelled';
    if (filter === 'SAVED') return validSavedMatches.some((sm) => sm.id === m.id);
    return true;
  });

  const getEmptyStateInfo = (currentFilter) => {
    switch (currentFilter) {
      case 'LIVE':
        return {
          icon: '🔴',
          title: 'No Live Matches In Progress',
          desc: 'There are no ball-by-ball live matches currently active.',
          btnText: 'Start Live Match',
          btnAction: onStartScoring
        };
      case 'UPCOMING':
        return {
          icon: '📅',
          title: 'No Upcoming Scheduled Matches',
          desc: 'No matches are currently scheduled. Click below to schedule a match in advance.',
          btnText: 'Start Quick Match',
          btnAction: onStartScoring
        };
      case 'COMPLETED':
        return {
          icon: '🏆',
          title: 'No Completed Matches Yet',
          desc: 'Finished match scorecards will automatically appear here once live matches conclude.',
          btnText: 'Start New Match',
          btnAction: onStartScoring
        };
      case 'CANCELLED':
        return {
          icon: '🚫',
          title: 'No Cancelled or Abandoned Matches',
          desc: 'Matches that are cancelled or abandoned during live scoring will be listed here.',
          btnText: 'View All Matches',
          btnAction: () => setFilter('ALL')
        };
      case 'SAVED':
        return {
          icon: '💾',
          title: 'No Saved Matches',
          desc: "You haven't bookmarked any matches yet. Click the bookmark icon on any match card to save it here for quick access.",
          btnText: 'Browse All Matches',
          btnAction: () => setFilter('ALL')
        };
      default:
        return {
          icon: '🏏',
          title: 'No Matches Available',
          desc: "You haven't created any matches yet. Click 'Start Match' to begin live ball-by-ball scoring.",
          btnText: 'Start Match Now',
          btnAction: onStartScoring
        };
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Quick Action Buttons */}
      <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-yellow-500/30 relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6 shadow-2xl">
        <div className="absolute top-0 right-0 w-80 h-80 bg-yellow-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="space-y-2 text-center md:text-left z-10">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-yellow-400/10 border border-yellow-400/30 text-yellow-400 text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
            <span>CRICDRIVE REAL-TIME SCORING DASHBOARD</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white font-heading tracking-wider">
            Drive Every Match Ball By Ball
          </h1>
          <p className="text-emerald-300 text-sm max-w-xl">
            Start quick matches, host tournaments, or follow live ball-by-ball scorecards with real-time WebSocket sync.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3 z-10 w-full sm:w-auto">
          <button
            onClick={onStartScoring}
            className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-600 text-emerald-950 font-extrabold text-sm hover:brightness-110 transition-all shadow-xl flex items-center justify-center space-x-2 cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>Start Match</span>
          </button>

          <button
            onClick={onHostTournament}
            className="w-full sm:w-auto px-6 py-3.5 rounded-2xl glass-card border border-yellow-500/40 text-yellow-400 font-extrabold text-sm hover:bg-yellow-400/10 transition-all shadow-xl flex items-center justify-center space-x-2 cursor-pointer"
          >
            <Trophy className="w-5 h-5" />
            <span>Host Tournament</span>
          </button>
        </div>
      </div>

      {/* Upcoming Tournaments Section Header */}
      {upcomingTournaments.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white font-heading flex items-center space-x-2">
              <Trophy className="w-5 h-5 text-yellow-400" />
              <span>Upcoming Tournaments</span>
            </h2>
            <span className="text-xs text-emerald-400 font-medium">
              {upcomingTournaments.length} active tournaments
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {upcomingTournaments.map((trn) => (
              <div
                key={trn.id}
                onClick={() => onSelectTournamentCard(trn)}
                className="glass-card p-5 rounded-2xl border border-yellow-500/30 hover:border-yellow-400 transition-all cursor-pointer space-y-3 group shadow-lg"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <span className="px-2.5 py-0.5 rounded-full bg-yellow-400/20 text-yellow-300 font-extrabold text-[10px] uppercase tracking-wider">
                      UPCOMING TOURNAMENT
                    </span>
                    <h3 className="text-lg font-extrabold text-white group-hover:text-yellow-400 transition-colors font-heading mt-1">
                      {trn.name}
                    </h3>
                  </div>
                  <span className="text-xs text-emerald-400 font-bold px-3 py-1 rounded-xl bg-emerald-950 border border-emerald-800">
                    {trn.matchType} • {trn.totalOvers} Overs
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Match Filter Tabs */}
      <div className="flex items-center justify-between border-b border-emerald-800 pb-3 flex-wrap gap-2">
        <div className="flex items-center space-x-2 overflow-x-auto pb-1">
          {[
            { id: 'ALL', label: 'All Matches' },
            { id: 'LIVE', label: `Live (${liveMatches.length})` },
            { id: 'UPCOMING', label: 'Upcoming' },
            { id: 'COMPLETED', label: 'Completed' },
            { id: 'CANCELLED', label: `Cancelled (${cancelledMatches.length})` },
            { id: 'SAVED', label: `Saved Matches (${validSavedMatches.length})` }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-yellow-400 text-emerald-950 shadow-lg'
                  : 'bg-emerald-950/70 text-emerald-300 hover:text-white border border-emerald-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Matches Grid & Custom Contextual Empty States */}
      {filteredMatches.length === 0 ? (
        (() => {
          const emptyInfo = getEmptyStateInfo(filter);
          return (
            <div className="glass-card p-12 rounded-3xl border border-emerald-800 text-center space-y-4 shadow-xl">
              <div className="w-16 h-16 mx-auto rounded-full bg-yellow-400/10 text-yellow-400 font-bold text-3xl flex items-center justify-center border border-yellow-400/30">
                {emptyInfo.icon}
              </div>
              <h3 className="text-xl font-extrabold text-white font-heading">{emptyInfo.title}</h3>
              <p className="text-xs text-emerald-300 max-w-sm mx-auto leading-relaxed">
                {emptyInfo.desc}
              </p>
              <button
                onClick={emptyInfo.btnAction}
                className="px-6 py-2.5 rounded-xl bg-yellow-400 text-emerald-950 font-extrabold text-xs hover:bg-yellow-300 transition-all cursor-pointer inline-flex items-center space-x-2 shadow-md"
              >
                <PlusCircle className="w-4 h-4" />
                <span>{emptyInfo.btnText}</span>
              </button>
            </div>
          );
        })()
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredMatches.map((match) => {
            const inn1 = match.innings?.[0];
            const inn2 = match.innings?.[1];
            const isLive = match.status === 'live';
            const isCompleted = match.status === 'completed';
            const isCancelled = match.status === 'abandoned' || match.status === 'cancelled';
            const isSaved = savedMatchIds.includes(match.id);

            return (
              <div
                key={match.id}
                onClick={() => onSelectMatch(match)}
                className={`glass-card p-5 rounded-2xl border transition-all cursor-pointer space-y-4 group relative overflow-hidden shadow-lg ${
                  isLive
                    ? 'border-yellow-400/60 bg-gradient-to-br from-emerald-950 via-emerald-950 to-yellow-950/20'
                    : isCancelled
                    ? 'border-red-500/40 bg-red-950/20'
                    : 'border-emerald-800 hover:border-yellow-500/50'
                }`}
              >
                {/* Status Header */}
                <div className="flex justify-between items-center text-xs">
                  <div className="flex items-center space-x-2">
                    {isLive ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-red-600 text-white font-extrabold text-[10px] tracking-wider uppercase flex items-center space-x-1 animate-pulse">
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                        <span>LIVE SCORING</span>
                      </span>
                    ) : isCompleted ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-800/80 text-emerald-300 font-bold text-[10px] uppercase">
                        COMPLETED
                      </span>
                    ) : isCancelled ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-red-950 text-red-300 border border-red-500/40 font-extrabold text-[10px] uppercase">
                        MATCH CANCELLED
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold text-[10px] uppercase">
                        UPCOMING
                      </span>
                    )}

                    {match.tournamentName && (
                      <span className="text-[10px] text-yellow-400 font-semibold px-2 py-0.5 rounded bg-yellow-400/10 border border-yellow-400/20">
                        🏆 {match.tournamentName}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center space-x-2">
                    <span className="text-emerald-400 font-mono text-[11px]">
                      {match.totalOvers} Overs • {match.venue || 'Stadium'}
                    </span>
                    <button
                      onClick={(e) => handleToggleSave(e, match.id)}
                      className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                        isSaved
                          ? 'bg-yellow-400 text-emerald-950 border-yellow-300'
                          : 'bg-emerald-950 text-emerald-400 border-emerald-800 hover:text-white'
                      }`}
                      title={isSaved ? 'Match Saved' : 'Save Match'}
                    >
                      <Bookmark className="w-3.5 h-3.5 fill-current" />
                    </button>
                  </div>
                </div>

                {/* Team Scores Body (Clean Text Names - No Emojis/Logos) */}
                <div className="py-4 space-y-3">
                  {/* Team A */}
                  <div className="flex justify-between items-center">
                    <div className="flex items-center space-x-2">
                      <span className="font-extrabold text-white text-base group-hover:text-yellow-400 transition-colors">
                        {match.teamA?.name}
                      </span>
                    </div>
                    <div className="text-right font-heading">
                      {inn1 ? (
                        <span className="text-2xl font-extrabold text-white">
                          {inn1.totalRuns}/{inn1.totalWickets}
                          <span className="text-xs font-sans text-emerald-400 ml-1">
                            ({inn1.oversBowled} ov)
                          </span>
                        </span>
                      ) : (
                        <span className="text-xs text-emerald-500 font-sans">Yet to bat</span>
                      )}
                    </div>
                  </div>

                  {/* Team B */}
                  <div className="flex justify-between items-center">
                    <div className="flex items-center space-x-2">
                      <span className="font-extrabold text-white text-base group-hover:text-yellow-400 transition-colors">
                        {match.teamB?.name}
                      </span>
                    </div>
                    <div className="text-right font-heading">
                      {inn2 ? (
                        <span className="text-2xl font-extrabold text-yellow-400">
                          {inn2.totalRuns}/{inn2.totalWickets}
                          <span className="text-xs font-sans text-emerald-400 ml-1">
                            ({inn2.oversBowled} ov)
                          </span>
                        </span>
                      ) : (
                        <span className="text-xs text-emerald-500 font-sans">Yet to bat</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Result or Status Summary */}
                <div className="pt-2 border-t border-emerald-800/80 flex items-center justify-between text-xs">
                  {isCompleted ? (
                    <span className="text-yellow-300 font-semibold truncate">
                      🏆 {match.result?.winner} won by {match.result?.margin}
                    </span>
                  ) : isCancelled ? (
                    <span className="text-red-400 font-bold truncate">
                      🚫 {match.result?.margin || match.result?.winner || 'Match Cancelled by Scorer'}
                    </span>
                  ) : isLive ? (
                    <span className="text-emerald-300 font-semibold flex items-center space-x-1">
                      <span className="w-2 h-2 rounded-full bg-yellow-400 animate-ping" />
                      <span>Click to open live scoring control desk</span>
                    </span>
                  ) : (
                    <span className="text-emerald-400">Scheduled Match</span>
                  )}

                  <div className="flex items-center space-x-2">
                    {isCompleted && onRematch && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onRematch({
                            teamA: match.teamA.name,
                            teamB: match.teamB.name,
                            totalOvers: match.totalOvers,
                            venue: match.venue
                          });
                        }}
                        className="px-2.5 py-1 rounded-lg bg-yellow-400/20 text-yellow-400 border border-yellow-400/30 hover:bg-yellow-400 hover:text-emerald-950 font-bold text-[11px] flex items-center space-x-1 transition-all cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Rematch</span>
                      </button>
                    )}

                    {(isCancelled || onDeleteMatch) && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onDeleteMatch) {
                            onDeleteMatch(match.id);
                          }
                        }}
                        className="px-2.5 py-1 rounded-lg bg-red-950 text-red-300 border border-red-500/40 hover:bg-red-900 font-bold text-[11px] flex items-center space-x-1 transition-all cursor-pointer"
                        title="Permanently Delete Match"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
