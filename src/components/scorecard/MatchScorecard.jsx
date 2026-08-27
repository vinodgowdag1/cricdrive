import React, { useState, useEffect } from 'react';
import { Trophy, Award, ArrowLeft, Download, Bookmark, RotateCcw, CheckCircle } from 'lucide-react';
import confetti from 'canvas-confetti';
import { toggleSaveMatchId, getStoredSavedMatchIds } from '../../services/storage';

export const MatchScorecard = ({ match, onBack, onReopenLiveMatch, onRematch, onNotify }) => {
  const [activeTab, setActiveTab] = useState('summary'); // 'summary' | 'inn1' | 'inn2'
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    const savedIds = getStoredSavedMatchIds();
    setIsSaved(savedIds.includes(match.id));

    if (match.status === 'completed') {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    }
  }, [match.id, match.status]);

  const inn1 = match.innings?.[0];
  const inn2 = match.innings?.[1];

  // Direct PDF / Print Scorecard Download to User Device
  const handleDownloadPdfScorecard = () => {
    window.print();
  };

  // Toggle Save Scorecard to Saved Matches Tab
  const handleSaveScorecard = () => {
    const nowSaved = toggleSaveMatchId(match.id);
    setIsSaved(nowSaved);
    if (onNotify) {
      if (nowSaved) {
        onNotify('💾 Scorecard Saved', `Saved ${match.teamA.name} vs ${match.teamB.name} to your Saved Matches tab!`);
      } else {
        onNotify('🗑️ Scorecard Removed', `Removed from Saved Matches.`);
      }
    }
  };

  const isCancelled = match.status === 'abandoned' || match.status === 'cancelled';
  const isCompleted = match.status === 'completed';

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16 print:p-0 print:m-0 print:bg-white print:text-black">
      {/* PRINT-ONLY LOGO HEADER AT VERY TOP FOR PDF DOWNLOAD */}
      <div className="print-only mb-6 text-center border-b-2 border-yellow-500 pb-4">
        <div className="flex items-center justify-center space-x-2">
          <span className="text-4xl">⚡</span>
          <h1 className="text-3xl font-extrabold text-black font-heading tracking-wider">CRICDRIVE SCORECARD</h1>
        </div>
        <p className="text-xs text-gray-600 font-semibold mt-1">Official Ball-by-Ball Match Report</p>
      </div>

      {/* Navigation & Actions Bar (HIDDEN IN PRINT / PDF DOWNLOAD) */}
      <div className="flex flex-wrap items-center justify-between gap-2 glass-panel p-4 rounded-2xl border border-yellow-500/30 print:hidden">
        <button
          onClick={onBack}
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-yellow-400 to-amber-500 text-emerald-950 hover:brightness-110 flex items-center space-x-1.5 text-xs font-extrabold shadow-lg cursor-pointer transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Exit Scorecard</span>
        </button>

        <h2 className="text-lg font-bold text-white font-heading">Match Scorecard & Summary</h2>

        <div className="flex items-center space-x-2">
          {/* Rematch Button for Completed Match */}
          {isCompleted && onRematch && (
            <button
              onClick={() =>
                onRematch({
                  teamA: match.teamA.name,
                  teamB: match.teamB.name,
                  totalOvers: match.totalOvers,
                  venue: match.venue
                })
              }
              className="px-3 py-1.5 rounded-lg bg-yellow-400 text-emerald-950 hover:bg-yellow-300 transition-all text-xs font-extrabold flex items-center space-x-1 cursor-pointer shadow"
              title="Start a Rematch between these two teams"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Rematch</span>
            </button>
          )}

          {/* Reverse Last Ball / Restore Option */}
          {onReopenLiveMatch && (
            <button
              onClick={() => onReopenLiveMatch(match)}
              className="px-3 py-1.5 rounded-lg bg-yellow-400/20 text-yellow-400 border border-yellow-400/30 hover:bg-yellow-400 hover:text-emerald-950 transition-all text-xs font-bold flex items-center space-x-1 cursor-pointer"
              title={isCancelled ? "Restore & Resume Match" : "Reverse Last Ball / Edit Final Ball of Match"}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isCancelled ? 'Restore Match' : 'Reverse Last Ball'}</span>
            </button>
          )}

          {/* Download Scorecard PDF Button */}
          <button
            onClick={handleDownloadPdfScorecard}
            className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white border border-emerald-500 hover:bg-emerald-600 transition-all text-xs font-bold flex items-center space-x-1 cursor-pointer"
            title="Download Scorecard PDF"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download PDF Scorecard</span>
          </button>

          {/* Save Scorecard Button */}
          <button
            onClick={handleSaveScorecard}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1 transition-all cursor-pointer border ${
              isSaved
                ? 'bg-yellow-400 text-emerald-950 border-yellow-400 shadow'
                : 'bg-yellow-400/20 text-yellow-400 border-yellow-400/30 hover:bg-yellow-400 hover:text-emerald-950'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
            <span>{isSaved ? 'Saved in Saved Matches' : 'Save Scorecard'}</span>
          </button>
        </div>
      </div>

      {/* Cancellation Notice Banner if Cancelled */}
      {isCancelled && (
        <div className="p-4 rounded-2xl bg-red-950/80 border border-red-500/50 text-red-200 text-xs font-bold flex flex-col sm:flex-row items-center justify-between gap-3 print:hidden">
          <div className="space-y-0.5 text-center sm:text-left">
            <span className="text-base font-extrabold text-red-400">🚫 MATCH CANCELLED BY ACCIDENT?</span>
            <p className="text-[11px] text-red-300">
              This match was cancelled. Click "Restore Match" to immediately un-cancel and resume scoring!
            </p>
          </div>

          {onReopenLiveMatch && (
            <button
              onClick={() => onReopenLiveMatch(match)}
              className="px-4 py-2 rounded-xl bg-yellow-400 text-emerald-950 font-extrabold shadow flex items-center space-x-1.5 hover:bg-yellow-300 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Restore & Resume Match</span>
            </button>
          )}
        </div>
      )}

      {/* Match Result Banner (PROMINENT WINNER DISPLAY) */}
      <div className="glass-panel p-6 rounded-3xl border border-yellow-500/40 text-center space-y-2 relative overflow-hidden shadow-2xl print:border-black print:text-black print:bg-white">
        <div className="text-xs font-bold text-yellow-400 uppercase tracking-widest print:text-black">
          📍 {match.venue} • {match.date}
        </div>

        {match.result ? (
          <div className="space-y-2 py-2">
            <div className="inline-block px-5 py-2 rounded-full bg-gradient-to-r from-red-600 via-rose-600 to-red-700 text-white font-extrabold text-lg sm:text-2xl shadow-xl font-heading tracking-wide print:bg-gray-200 print:text-black">
              {isCancelled ? '🚫 MATCH CANCELLED / ABANDONED' : `🏆 WINNER: ${match.result.winner.toUpperCase()}`}
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white font-heading tracking-wide print:text-black">
              {isCancelled ? (match.result.margin || match.result.winner || 'Match Cancelled by Scorer') : `${match.result.winner} ${match.result.margin}`}
            </h1>

            {match.result.playerOfMatch && (
              <p className="text-xs text-yellow-300 font-semibold flex items-center justify-center space-x-1 print:text-black">
                <Award className="w-4 h-4 text-yellow-400 print:text-black" />
                <span>Player of the Match: <strong className="text-white print:text-black">{match.result.playerOfMatch}</strong></span>
              </p>
            )}
          </div>
        ) : (
          <div className="text-xl font-bold text-yellow-400 print:text-black">Match in Progress (LIVE)</div>
        )}

        {/* Quick Scores Banner */}
        <div className="pt-4 grid grid-cols-2 gap-4 max-w-md mx-auto">
          <div className="glass-card p-3 rounded-xl border border-emerald-700/60 print:border-gray-400 print:bg-white">
            <div className="text-xs font-bold text-emerald-300 print:text-black">{inn1?.battingTeam}</div>
            <div className="text-2xl font-extrabold text-white font-heading print:text-black">
              {inn1?.totalRuns}/{inn1?.totalWickets}
            </div>
            <div className="text-[10px] text-emerald-400 print:text-black">({inn1?.oversBowled} Overs)</div>
          </div>

          <div className="glass-card p-3 rounded-xl border border-emerald-700/60 print:border-gray-400 print:bg-white">
            <div className="text-xs font-bold text-yellow-400 print:text-black">{inn2?.battingTeam || '2nd Innings'}</div>
            <div className="text-2xl font-extrabold text-yellow-400 font-heading print:text-black">
              {inn2?.totalRuns || 0}/{inn2?.totalWickets || 0}
            </div>
            <div className="text-[10px] text-emerald-400 print:text-black">({inn2?.oversBowled || 0} Overs)</div>
          </div>
        </div>
      </div>

      {/* Scorecard Sub-tabs (HIDDEN IN PRINT / PDF DOWNLOAD) */}
      <div className="flex items-center justify-center space-x-2 border-b border-emerald-800 pb-2 print:hidden">
        {[
          { id: 'summary', label: 'Summary' },
          { id: 'inn1', label: `${inn1?.battingTeam || '1st Innings'}` },
          { id: 'inn2', label: `${inn2?.battingTeam || '2nd Innings'}` }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === tab.id
                ? 'bg-yellow-400 text-emerald-950 shadow-md'
                : 'text-emerald-300 hover:text-white bg-emerald-950/60'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* SCREEN VIEW: Interactive Tabs */}
      <div className="print:hidden space-y-6">
        {(activeTab === 'inn1' || activeTab === 'inn2') && (
          <div className="space-y-6">
            {/* Batting Card */}
            <div className="glass-panel p-5 rounded-2xl border border-emerald-700/60 space-y-3">
              <h3 className="text-base font-bold text-yellow-400 font-heading uppercase">Batting Scorecard</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-emerald-400 border-b border-emerald-800">
                      <th className="py-2">Batter</th>
                      <th className="py-2">Dismissal</th>
                      <th className="py-2 text-right">R</th>
                      <th className="py-2 text-right">B</th>
                      <th className="py-2 text-right">4s</th>
                      <th className="py-2 text-right">6s</th>
                      <th className="py-2 text-right">SR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-900/50">
                    {(activeTab === 'inn1' ? inn1 : inn2)?.battingCard?.map((b, i) => (
                      <tr key={i} className="text-white hover:bg-emerald-900/20">
                        <td className="py-2.5 font-bold">{b.name}</td>
                        <td className="py-2.5 text-emerald-300 text-[11px]">{b.howOut}</td>
                        <td className="py-2.5 text-right font-bold text-yellow-400">{b.runs}</td>
                        <td className="py-2.5 text-right">{b.balls}</td>
                        <td className="py-2.5 text-right">{b.fours}</td>
                        <td className="py-2.5 text-right">{b.sixes}</td>
                        <td className="py-2.5 text-right font-mono">{b.sr}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Bowling Card */}
            <div className="glass-panel p-5 rounded-2xl border border-emerald-700/60 space-y-3">
              <h3 className="text-base font-bold text-yellow-400 font-heading uppercase">Bowling Figures</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-emerald-400 border-b border-emerald-800">
                      <th className="py-2">Bowler</th>
                      <th className="py-2 text-right">O</th>
                      <th className="py-2 text-right">M</th>
                      <th className="py-2 text-right">R</th>
                      <th className="py-2 text-right">W</th>
                      <th className="py-2 text-right">Econ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-900/50">
                    {(activeTab === 'inn1' ? inn1 : inn2)?.bowlingCard?.map((b, i) => (
                      <tr key={i} className="text-white hover:bg-emerald-900/20">
                        <td className="py-2.5 font-bold">{b.name}</td>
                        <td className="py-2.5 text-right">{b.overs}</td>
                        <td className="py-2.5 text-right">{b.maidens}</td>
                        <td className="py-2.5 text-right">{b.runs}</td>
                        <td className="py-2.5 text-right font-bold text-yellow-400">{b.wickets}</td>
                        <td className="py-2.5 text-right font-mono">{b.economy}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'summary' && (
          <div className="space-y-4">
            <div className="glass-card p-5 rounded-2xl border border-emerald-700/60 space-y-2">
              <h4 className="font-bold text-yellow-400 text-sm font-heading">Fall of Wickets Timeline</h4>
              <div className="flex flex-wrap gap-2 pt-1">
                {inn1?.fallOfWickets?.map((f, idx) => (
                  <span key={idx} className="px-3 py-1 rounded-lg bg-emerald-950 text-xs text-emerald-200 border border-emerald-800">
                    {f.wicketNum}-{f.runs} ({f.batterOut}, {f.over} ov)
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* PRINT-ONLY SECTION: Renders BOTH Innings 1 & Innings 2 Batting & Bowling tables in full for PDF export */}
      <div className="print-only print-full-scorecard space-y-6">
        {/* Innings 1 */}
        {inn1 && (
          <div className="border border-gray-400 p-4 rounded-xl space-y-3">
            <h3 className="text-base font-bold text-black border-b border-gray-400 pb-1">
              1st Innings — {inn1.battingTeam} ({inn1.totalRuns}/{inn1.totalWickets}, {inn1.oversBowled} ov)
            </h3>
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-400 font-bold">
                  <th className="py-1">Batter</th>
                  <th className="py-1">Dismissal</th>
                  <th className="py-1 text-right">R</th>
                  <th className="py-1 text-right">B</th>
                  <th className="py-1 text-right">4s</th>
                  <th className="py-1 text-right">6s</th>
                  <th className="py-1 text-right">SR</th>
                </tr>
              </thead>
              <tbody>
                {inn1.battingCard?.map((b, i) => (
                  <tr key={i} className="border-b border-gray-200">
                    <td className="py-1 font-bold">{b.name}</td>
                    <td className="py-1 text-[10px]">{b.howOut}</td>
                    <td className="py-1 text-right font-bold">{b.runs}</td>
                    <td className="py-1 text-right">{b.balls}</td>
                    <td className="py-1 text-right">{b.fours}</td>
                    <td className="py-1 text-right">{b.sixes}</td>
                    <td className="py-1 text-right font-mono">{b.sr}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <h4 className="text-xs font-bold text-black pt-2">Bowling</h4>
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-400 font-bold">
                  <th className="py-1">Bowler</th>
                  <th className="py-1 text-right">O</th>
                  <th className="py-1 text-right">M</th>
                  <th className="py-1 text-right">R</th>
                  <th className="py-1 text-right">W</th>
                  <th className="py-1 text-right">Econ</th>
                </tr>
              </thead>
              <tbody>
                {inn1.bowlingCard?.map((b, i) => (
                  <tr key={i} className="border-b border-gray-200">
                    <td className="py-1 font-bold">{b.name}</td>
                    <td className="py-1 text-right">{b.overs}</td>
                    <td className="py-1 text-right">{b.maidens}</td>
                    <td className="py-1 text-right">{b.runs}</td>
                    <td className="py-1 text-right font-bold">{b.wickets}</td>
                    <td className="py-1 text-right font-mono">{b.economy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Innings 2 */}
        {inn2 && (
          <div className="border border-gray-400 p-4 rounded-xl space-y-3">
            <h3 className="text-base font-bold text-black border-b border-gray-400 pb-1">
              2nd Innings — {inn2.battingTeam} ({inn2.totalRuns}/{inn2.totalWickets}, {inn2.oversBowled} ov)
            </h3>
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-400 font-bold">
                  <th className="py-1">Batter</th>
                  <th className="py-1">Dismissal</th>
                  <th className="py-1 text-right">R</th>
                  <th className="py-1 text-right">B</th>
                  <th className="py-1 text-right">4s</th>
                  <th className="py-1 text-right">6s</th>
                  <th className="py-1 text-right">SR</th>
                </tr>
              </thead>
              <tbody>
                {inn2.battingCard?.map((b, i) => (
                  <tr key={i} className="border-b border-gray-200">
                    <td className="py-1 font-bold">{b.name}</td>
                    <td className="py-1 text-[10px]">{b.howOut}</td>
                    <td className="py-1 text-right font-bold">{b.runs}</td>
                    <td className="py-1 text-right">{b.balls}</td>
                    <td className="py-1 text-right">{b.fours}</td>
                    <td className="py-1 text-right">{b.sixes}</td>
                    <td className="py-1 text-right font-mono">{b.sr}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <h4 className="text-xs font-bold text-black pt-2">Bowling</h4>
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-400 font-bold">
                  <th className="py-1">Bowler</th>
                  <th className="py-1 text-right">O</th>
                  <th className="py-1 text-right">M</th>
                  <th className="py-1 text-right">R</th>
                  <th className="py-1 text-right">W</th>
                  <th className="py-1 text-right">Econ</th>
                </tr>
              </thead>
              <tbody>
                {inn2.bowlingCard?.map((b, i) => (
                  <tr key={i} className="border-b border-gray-200">
                    <td className="py-1 font-bold">{b.name}</td>
                    <td className="py-1 text-right">{b.overs}</td>
                    <td className="py-1 text-right">{b.maidens}</td>
                    <td className="py-1 text-right">{b.runs}</td>
                    <td className="py-1 text-right font-bold">{b.wickets}</td>
                    <td className="py-1 text-right font-mono">{b.economy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
