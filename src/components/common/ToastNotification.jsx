import React, { useState, useEffect } from 'react';
import { Bell, X, ArrowRight } from 'lucide-react';

export const ToastNotification = ({ toast, onClose }) => {
  const [slideOut, setSlideOut] = useState(false);
  const [dragStartX, setDragStartX] = useState(null);

  useEffect(() => {
    if (!toast) return;

    // Auto-dismiss after 5 seconds
    const timer = setTimeout(() => {
      handleDismiss();
    }, 5000);

    return () => clearTimeout(timer);
  }, [toast]);

  const handleDismiss = () => {
    setSlideOut(true);
    setTimeout(() => {
      if (onClose) onClose(toast?.id);
    }, 300);
  };

  // Drag / Slide Right gesture handling
  const handleTouchStart = (e) => {
    setDragStartX(e.touches[0].clientX);
  };

  const handleTouchMove = (e) => {
    if (dragStartX === null) return;
    const currentX = e.touches[0].clientX;
    const diffX = currentX - dragStartX;
    if (diffX > 50) {
      // Swiped right more than 50px
      handleDismiss();
      setDragStartX(null);
    }
  };

  if (!toast) return null;

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      className={`fixed top-4 right-4 z-50 max-w-sm w-full p-4 rounded-2xl glass-panel border border-yellow-400/50 shadow-2xl transition-all duration-300 transform ${
        slideOut ? 'translate-x-full opacity-0' : 'translate-x-0 opacity-100 animate-bounce-short'
      }`}
    >
      <div className="flex items-start justify-between space-x-3">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 rounded-xl bg-yellow-400/20 text-yellow-400">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-white text-xs font-heading">{toast.title}</h4>
            <p className="text-[11px] text-emerald-200 mt-0.5 leading-tight">{toast.message}</p>
          </div>
        </div>

        <button
          onClick={handleDismiss}
          className="text-emerald-400 hover:text-white p-1 rounded-lg hover:bg-emerald-800/40 cursor-pointer"
          title="Slide right or click to dismiss"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="mt-2 flex items-center justify-between text-[10px] text-emerald-400 border-t border-emerald-800/60 pt-1.5">
        <span>🕒 {toast.time || 'Just now'}</span>
        <span className="text-yellow-400 flex items-center space-x-1 font-semibold">
          <span>Slide right to dismiss</span>
          <ArrowRight className="w-3 h-3" />
        </span>
      </div>
    </div>
  );
};
