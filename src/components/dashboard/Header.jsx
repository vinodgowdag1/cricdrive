import React, { useState } from 'react';
import { Menu, X, Bell, Trophy, PlusCircle, Activity, Bookmark, User, Calendar, LogOut, Radio, XCircle } from 'lucide-react';
import { CricDriveLogo } from '../common/CricDriveLogo';

export const Header = ({
  user,
  activeTab,
  setActiveTab,
  onStartMatch,
  onScheduleMatch,
  onHostTournament,
  onOpenAuth,
  onLogout,
  notifications = [],
  onClearNotifications,
  onMarkNotificationRead
}) => {
  const [showMenu, setShowMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleNav = (tab) => {
    setActiveTab(tab);
    setShowMenu(false);
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-[#071711]/90 backdrop-blur-md border-b border-yellow-500/20 px-4 lg:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          
          {/* Top-Left Menu Drawer Button & Brand Logo */}
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setShowMenu(true)}
              className="p-2 rounded-xl bg-yellow-400/10 text-yellow-400 border border-yellow-400/30 hover:bg-yellow-400 hover:text-emerald-950 transition-all flex items-center space-x-1.5 font-bold text-xs cursor-pointer shadow"
              title="Open Navigation Menu"
            >
              <Menu className="w-5 h-5" />
              <span className="hidden sm:inline font-heading uppercase tracking-wider">Menu</span>
            </button>

            <div onClick={() => handleNav('matches')}>
              <CricDriveLogo size="md" />
            </div>
          </div>

          {/* Quick Header Action Buttons */}
          <nav className="hidden lg:flex items-center space-x-2">
            <button
              onClick={() => handleNav('matches')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
                activeTab === 'matches'
                  ? 'bg-yellow-400/20 text-yellow-400 border border-yellow-400/40'
                  : 'text-emerald-200 hover:text-white hover:bg-emerald-900/40'
              }`}
            >
              <Activity className="w-4 h-4" />
              <span>All Matches</span>
            </button>

            <button
              onClick={() => handleNav('scheduled')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
                activeTab === 'scheduled'
                  ? 'bg-yellow-400/20 text-yellow-400 border border-yellow-400/40'
                  : 'text-emerald-200 hover:text-white hover:bg-emerald-900/40'
              }`}
            >
              <Calendar className="w-4 h-4 text-yellow-400" />
              <span>Scheduled Matches</span>
            </button>

            <button
              onClick={onStartMatch}
              className="px-4 py-2 rounded-xl text-xs font-extrabold text-emerald-950 bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-500 hover:brightness-110 shadow-lg transition-all cursor-pointer flex items-center space-x-1"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Start Match</span>
            </button>
          </nav>

          {/* Right Notification & Profile Bar */}
          <div className="flex items-center space-x-3">
            {/* Functional Notifications Bell */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2.5 rounded-xl bg-emerald-900/50 text-emerald-200 hover:text-yellow-400 border border-emerald-700/40 transition-colors relative cursor-pointer"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-yellow-400 animate-ping" />
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 p-4 glass-panel rounded-2xl shadow-2xl z-50 border border-yellow-500/30 text-xs space-y-3">
                  <div className="flex items-center justify-between border-b border-emerald-800 pb-2">
                    <div className="font-bold text-white flex items-center space-x-1.5">
                      <span>Match Notifications</span>
                      {unreadCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-yellow-400 text-emerald-950 font-bold text-[10px]">
                          {unreadCount} New
                        </span>
                      )}
                    </div>
                    {notifications.length > 0 && (
                      <button
                        onClick={onClearNotifications}
                        className="text-[10px] text-red-300 hover:underline"
                      >
                        Clear All
                      </button>
                    )}
                  </div>

                  <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                    {notifications.length === 0 ? (
                      <p className="text-emerald-400 text-center py-4">No notifications yet</p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => onMarkNotificationRead(n.id)}
                          className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                            n.read
                              ? 'bg-emerald-950/40 border-emerald-800/40 text-emerald-300'
                              : 'bg-yellow-400/10 border-yellow-400/30 text-white font-semibold'
                          }`}
                        >
                          <div className="flex justify-between items-start">
                            <span className="font-bold text-xs text-yellow-300">{n.title}</span>
                            <span className="text-[10px] text-emerald-400">{n.time}</span>
                          </div>
                          <p className="text-[11px] mt-1">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Avatar / Login Button */}
            {user ? (
              <button
                onClick={() => handleNav('profile')}
                className="flex items-center space-x-2 p-1.5 rounded-xl bg-emerald-900/60 border border-emerald-700/60 hover:border-yellow-400 transition-all cursor-pointer"
                title="View Profile"
              >
                <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-yellow-400 to-amber-500 text-emerald-950 font-bold text-xs flex items-center justify-center shadow">
                  {user.profilePicUrl ? (
                    <img src={user.profilePicUrl} alt={user.name} className="w-full h-full object-cover rounded-lg" />
                  ) : (
                    user.name?.charAt(0)?.toUpperCase() || 'U'
                  )}
                </div>
                <span className="hidden sm:inline text-xs font-bold text-white max-w-[100px] truncate">
                  {user.name}
                </span>
              </button>
            ) : (
              <button
                onClick={onOpenAuth}
                className="px-4 py-2 rounded-xl bg-yellow-400 text-emerald-950 font-extrabold text-xs hover:bg-yellow-300 transition-all cursor-pointer"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* TOP-LEFT MAIN MENU OVERLAY DRAWER */}
      {showMenu && (
        <div className="fixed inset-0 z-50 flex animate-fade-in">
          {/* Backdrop Blur */}
          <div
            onClick={() => setShowMenu(false)}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm transition-opacity"
          />

          {/* Sliding Left Menu Container */}
          <div className="relative w-full max-w-xs bg-[#071711] border-r border-yellow-500/30 h-full p-6 space-y-6 flex flex-col justify-between z-10 shadow-2xl overflow-y-auto">
            <div className="space-y-6">
              {/* Header inside Menu */}
              <div className="flex items-center justify-between border-b border-emerald-800 pb-4">
                <div className="flex items-center space-x-2.5">
                  <img src="/logo.svg" alt="CricDrive Logo" className="w-8 h-8" />
                  <div>
                    <span className="text-xl font-extrabold text-white font-heading">
                      CRIC<span className="text-gold-gradient">DRIVE</span>
                    </span>
                    <span className="block text-[10px] text-emerald-400 uppercase font-semibold">
                      Navigation Menu
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setShowMenu(false)}
                  className="p-1.5 rounded-lg text-emerald-400 hover:text-white hover:bg-emerald-900/60"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Navigation Options List — SINGLE Icon per Option */}
              <div className="space-y-2">
                <div className="text-[10px] font-bold text-yellow-400 uppercase tracking-widest px-3 mb-1">
                  MAIN VIEWS
                </div>

                <button
                  onClick={() => handleNav('matches')}
                  className={`w-full px-4 py-3 rounded-2xl text-xs font-bold text-left transition-all cursor-pointer flex items-center justify-between ${
                    activeTab === 'matches'
                      ? 'bg-yellow-400 text-emerald-950 shadow-md font-extrabold'
                      : 'bg-emerald-950/60 text-emerald-200 hover:bg-emerald-900 hover:text-white border border-emerald-800/60'
                  }`}
                >
                  <span className="flex items-center space-x-2.5">
                    <Activity className="w-4 h-4" />
                    <span>All Matches</span>
                  </span>
                </button>

                <button
                  onClick={() => handleNav('live')}
                  className={`w-full px-4 py-3 rounded-2xl text-xs font-bold text-left transition-all cursor-pointer flex items-center justify-between ${
                    activeTab === 'live'
                      ? 'bg-yellow-400 text-emerald-950 shadow-md font-extrabold'
                      : 'bg-emerald-950/60 text-emerald-200 hover:bg-emerald-900 hover:text-white border border-emerald-800/60'
                  }`}
                >
                  <span className="flex items-center space-x-2.5">
                    <Radio className="w-4 h-4 text-red-400 animate-pulse" />
                    <span>Live Matches</span>
                  </span>
                </button>

                <button
                  onClick={() => handleNav('scheduled')}
                  className={`w-full px-4 py-3 rounded-2xl text-xs font-bold text-left transition-all cursor-pointer flex items-center justify-between ${
                    activeTab === 'scheduled'
                      ? 'bg-yellow-400 text-emerald-950 shadow-md font-extrabold'
                      : 'bg-emerald-950/60 text-emerald-200 hover:bg-emerald-900 hover:text-white border border-emerald-800/60'
                  }`}
                >
                  <span className="flex items-center space-x-2.5">
                    <Calendar className="w-4 h-4 text-yellow-400" />
                    <span>Scheduled Matches</span>
                  </span>
                </button>

                <button
                  onClick={() => handleNav('tournaments')}
                  className={`w-full px-4 py-3 rounded-2xl text-xs font-bold text-left transition-all cursor-pointer flex items-center justify-between ${
                    activeTab === 'tournaments'
                      ? 'bg-yellow-400 text-emerald-950 shadow-md font-extrabold'
                      : 'bg-emerald-950/60 text-emerald-200 hover:bg-emerald-900 hover:text-white border border-emerald-800/60'
                  }`}
                >
                  <span className="flex items-center space-x-2.5">
                    <Trophy className="w-4 h-4 text-amber-400" />
                    <span>Upcoming Tournaments</span>
                  </span>
                </button>

                <button
                  onClick={() => handleNav('saved')}
                  className={`w-full px-4 py-3 rounded-2xl text-xs font-bold text-left transition-all cursor-pointer flex items-center justify-between ${
                    activeTab === 'saved'
                      ? 'bg-yellow-400 text-emerald-950 shadow-md font-extrabold'
                      : 'bg-emerald-950/60 text-emerald-200 hover:bg-emerald-900 hover:text-white border border-emerald-800/60'
                  }`}
                >
                  <span className="flex items-center space-x-2.5">
                    <Bookmark className="w-4 h-4 text-emerald-400" />
                    <span>Saved Matches</span>
                  </span>
                </button>

                <button
                  onClick={() => handleNav('cancelled')}
                  className={`w-full px-4 py-3 rounded-2xl text-xs font-bold text-left transition-all cursor-pointer flex items-center justify-between ${
                    activeTab === 'cancelled'
                      ? 'bg-yellow-400 text-emerald-950 shadow-md font-extrabold'
                      : 'bg-emerald-950/60 text-emerald-200 hover:bg-emerald-900 hover:text-white border border-emerald-800/60'
                  }`}
                >
                  <span className="flex items-center space-x-2.5">
                    <XCircle className="w-4 h-4 text-red-400" />
                    <span>Cancelled Matches</span>
                  </span>
                </button>

                <button
                  onClick={() => handleNav('profile')}
                  className={`w-full px-4 py-3 rounded-2xl text-xs font-bold text-left transition-all cursor-pointer flex items-center justify-between ${
                    activeTab === 'profile'
                      ? 'bg-yellow-400 text-emerald-950 shadow-md font-extrabold'
                      : 'bg-emerald-950/60 text-emerald-200 hover:bg-emerald-900 hover:text-white border border-emerald-800/60'
                  }`}
                >
                  <span className="flex items-center space-x-2.5">
                    <User className="w-4 h-4 text-yellow-300" />
                    <span>My Profile</span>
                  </span>
                </button>
              </div>

              {/* Quick Creation Actions */}
              <div className="space-y-2 pt-2 border-t border-emerald-800">
                <div className="text-[10px] font-bold text-yellow-400 uppercase tracking-widest px-3 mb-1">
                  ACTIONS
                </div>

                <button
                  onClick={() => {
                    setShowMenu(false);
                    onStartMatch();
                  }}
                  className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-yellow-400 to-amber-500 text-emerald-950 font-extrabold text-xs shadow-lg flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Start Match</span>
                </button>

                {onScheduleMatch && (
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      onScheduleMatch();
                    }}
                    className="w-full py-3 px-4 rounded-2xl bg-emerald-900 text-emerald-200 border border-yellow-500/40 hover:bg-yellow-400 hover:text-emerald-950 font-bold text-xs flex items-center justify-center space-x-2 cursor-pointer transition-all"
                  >
                    <Calendar className="w-4 h-4" />
                    <span>Schedule Match</span>
                  </button>
                )}

                <button
                  onClick={() => {
                    setShowMenu(false);
                    onHostTournament();
                  }}
                  className="w-full py-3 px-4 rounded-2xl bg-emerald-950/80 text-emerald-300 border border-emerald-800 font-bold text-xs flex items-center justify-center space-x-2 cursor-pointer hover:bg-emerald-900"
                >
                  <Trophy className="w-4 h-4" />
                  <span>Host Tournament</span>
                </button>
              </div>
            </div>

            {/* User Profile Footer in Menu */}
            {user && (
              <div className="pt-4 border-t border-emerald-800 flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <div className="w-9 h-9 rounded-xl bg-yellow-400 text-emerald-950 font-bold text-xs flex items-center justify-center shadow">
                    {user.name?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white">{user.name}</div>
                    <div className="text-[10px] text-emerald-400 font-mono">{user.mobile}</div>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setShowMenu(false);
                    onLogout();
                  }}
                  className="p-2 rounded-xl bg-red-950/80 text-red-300 border border-red-500/40 hover:bg-red-900 cursor-pointer"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
