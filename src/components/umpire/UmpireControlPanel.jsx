import React, { useState } from 'react';
import { ShieldAlert, CheckCircle2, XCircle, RefreshCw, AlertTriangle, AlertCircle } from 'lucide-react';

export const UmpireControlPanel = ({ match, onApplyDecision, onDrsReview, onAddPenaltyRuns }) => {
  const [showDrsModal, setShowDrsModal] = useState(false);
  const [drsReason, setDrsReason] = useState('LBW Appeal');
  const [reviewTeam, setReviewTeam] = useState('teamA');
  const [showPenaltyModal, setShowPenaltyModal] = useState(false);

  const currentInn = match.innings?.[match.currentInningsIndex - 1];
  const reviewsLeft = match.drsReviewsRemaining?.[reviewTeam] ?? 2;

  const handleConfirmDrs = (overturned) => {
    onDrsReview({
      team: reviewTeam,
      overturned,
      reason: drsReason
    });
    setShowDrsModal(false);
  };

  return (
    <div className="glass-panel p-4 rounded-2xl border border-yellow-500/30 space-y-3">
      <div className="flex items-center justify-between border-b border-emerald-800 pb-2">
        <h4 className="text-xs font-bold text-yellow-400 font-heading uppercase flex items-center space-x-1.5">
          <ShieldAlert className="w-4 h-4" />
          <span>Umpire & Official Control Desk</span>
        </h4>
        {currentInn?.isFreeHit && (
          <span className="px-2.5 py-0.5 rounded-full bg-yellow-400 text-emerald-950 font-extrabold text-[10px] animate-pulse">
            FREE HIT ACTIVE
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        {/* Signal Wide */}
        <button
          onClick={() => onApplyDecision({ extraType: 'wide', runsScored: 0 })}
          className="p-2.5 rounded-xl bg-emerald-950/80 border border-yellow-500/30 hover:border-yellow-400 text-yellow-400 font-bold transition-all cursor-pointer text-center"
        >
          Signal Wide (+1)
        </button>

        {/* Signal No-Ball */}
        <button
          onClick={() => onApplyDecision({ extraType: 'noball', runsScored: 0 })}
          className="p-2.5 rounded-xl bg-red-950/80 border border-red-500/30 hover:border-red-400 text-red-300 font-bold transition-all cursor-pointer text-center"
        >
          Signal No-Ball (Free Hit)
        </button>

        {/* DRS-Lite Review */}
        <button
          onClick={() => setShowDrsModal(true)}
          className="p-2.5 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold hover:bg-amber-500/30 transition-all cursor-pointer text-center flex items-center justify-center space-x-1"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>DRS Review</span>
        </button>

        {/* Add Penalty Runs (+5) */}
        <button
          onClick={() => onAddPenaltyRuns(5)}
          className="p-2.5 rounded-xl bg-emerald-900/60 border border-emerald-700/50 text-emerald-200 font-bold hover:text-white transition-all cursor-pointer text-center"
        >
          +5 Penalty Runs
        </button>
      </div>

      {/* DRS Review Modal */}
      {showDrsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="relative w-full max-w-sm p-5 glass-panel rounded-2xl border border-yellow-500/40 text-center space-y-4">
            <h3 className="text-lg font-bold text-white font-heading flex items-center justify-center space-x-2">
              <AlertTriangle className="w-5 h-5 text-yellow-400" />
              <span>DRS-Lite Decision Review</span>
            </h3>

            <div className="text-xs text-emerald-300">
              Reviews Remaining: <span className="font-bold text-yellow-400">{reviewsLeft}</span>
            </div>

            <div className="space-y-2 text-left text-xs">
              <label className="block text-emerald-200 font-semibold">Review Reason</label>
              <select
                value={drsReason}
                onChange={(e) => setDrsReason(e.target.value)}
                className="w-full px-3 py-2 rounded bg-emerald-950 border border-emerald-700 text-white font-medium"
              >
                <option value="LBW Appeal">LBW Pitching / Height Appeal</option>
                <option value="Caught Edge">Caught Behind / UltraEdge Appeal</option>
                <option value="Run Out Fair Delivery">Fair Delivery / No Ball Check</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => handleConfirmDrs(false)}
                className="py-2.5 rounded-xl bg-red-900/80 border border-red-500/40 text-red-200 font-bold text-xs hover:bg-red-800 flex items-center justify-center space-x-1"
              >
                <XCircle className="w-4 h-4" />
                <span>DECISION UPHELD</span>
              </button>

              <button
                onClick={() => handleConfirmDrs(true)}
                className="py-2.5 rounded-xl bg-emerald-700 border border-emerald-500 text-white font-bold text-xs hover:bg-emerald-600 flex items-center justify-center space-x-1"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>OVERTURN DECISION</span>
              </button>
            </div>

            <button
              onClick={() => setShowDrsModal(false)}
              className="text-xs text-emerald-400 hover:underline pt-1"
            >
              Cancel Review
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
