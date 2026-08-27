import React, { useState } from 'react';
import { Camera, Award, Shield, Activity, Target, Zap, Trophy, LogOut, Trash2, User, Edit3, X, Check, Calendar, Layers, AtSign } from 'lucide-react';
import { saveUser, saveRegisteredUser, normalizeUsername, isUsernameAvailableInStorage, generateUniqueUsernameInStorage, generateUniquePlayerIdInStorage } from '../../services/storage';
import { apiCheckUsername, apiUpdateProfile } from '../../services/api';

export const ProfileView = ({
  user,
  onOpenPhotoModal,
  matches = [],
  tournaments = [],
  onLogout,
  onProfileUpdated,
  onNotify,
  onSelectMatch
}) => {
  const [showEditModal, setShowEditModal] = useState(false);

  // Profile Edit Form State
  const [editName, setEditName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [usernameStatus, setUsernameStatus] = useState(null);
  const [editMobile, setEditMobile] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState('All-rounder');
  const [editBattingStyle, setEditBattingStyle] = useState('Right-hand bat');
  const [editBowlingStyle, setEditBowlingStyle] = useState('Right-arm fast-medium');
  const [editDob, setEditDob] = useState('1998-05-14');

  // 1. Matches where user participated in either team as a player
  const playerMatches = matches.filter((m) => {
    if (!user) return false;
    const inTeamA = m.teamA?.players?.some(
      (p) =>
        p.id === user.id ||
        p.playerId === user.playerId ||
        (p.name && user.name && p.name.toLowerCase().trim() === user.name.toLowerCase().trim())
    );
    const inTeamB = m.teamB?.players?.some(
      (p) =>
        p.id === user.id ||
        p.playerId === user.playerId ||
        (p.name && user.name && p.name.toLowerCase().trim() === user.name.toLowerCase().trim())
    );
    return inTeamA || inTeamB;
  });

  // 2. Matches created/hosted by user
  const createdMatches = matches.filter((m) => {
    if (!user) return false;
    return (
      (m.creatorMobile && (m.creatorMobile === user.mobile || m.creatorMobile === user.mobile_number)) ||
      (m.userId && m.userId === user.id)
    );
  });

  // 3. Tournaments created/hosted by user
  const createdTournaments = tournaments.filter((t) => {
    if (!user) return false;
    return (
      (t.creatorMobile && (t.creatorMobile === user.mobile || t.creatorMobile === user.mobile_number)) ||
      (t.userId && t.userId === user.id)
    );
  });

  // Calculate dynamic aggregated career statistics for user from ball-by-ball performance records
  let computedRuns = 0;
  let computedBalls = 0;
  let computedDismissals = 0;
  let computedWickets = 0;
  let computedRunsConceded = 0;
  let computedOversBowled = 0;
  let computedFifties = 0;
  let computedCenturies = 0;
  let highestScoreVal = 0;
  let highestScoreDisplay = '0';

  playerMatches.forEach((m) => {
    if (!m.innings || !Array.isArray(m.innings)) return;

    m.innings.forEach((inn) => {
      const battingList = (inn.battingCard && inn.battingCard.length > 0)
        ? inn.battingCard
        : (inn.batterStats || []);

      const bowlingList = (inn.bowlingCard && inn.bowlingCard.length > 0)
        ? inn.bowlingCard
        : (inn.bowlerStats || []);

      // Batter Performance
      battingList.forEach((b) => {
        const isUser =
          (b.playerId && user?.playerId && String(b.playerId) === String(user.playerId)) ||
          (b.id && user?.id && String(b.id) === String(user.id)) ||
          (b.name && user?.name && b.name.toLowerCase().trim() === user.name.toLowerCase().trim());

        if (isUser) {
          const r = Number(b.runs) || 0;
          const bl = Number(b.balls) || 0;
          computedRuns += r;
          computedBalls += bl;
          const isDismissed = b.isOut || (b.howOut && b.howOut !== 'Not Out' && b.howOut !== 'yet to bat' && b.howOut !== 'retired hurt');
          if (isDismissed) computedDismissals += 1;

          if (r >= 100) computedCenturies += 1;
          else if (r >= 50) computedFifties += 1;

          if (r > highestScoreVal) {
            highestScoreVal = r;
            highestScoreDisplay = isDismissed ? `${r}` : `${r}*`;
          }
        }
      });

      // Bowler Performance
      bowlingList.forEach((bw) => {
        const isUser =
          (bw.playerId && user?.playerId && String(bw.playerId) === String(user.playerId)) ||
          (bw.id && user?.id && String(bw.id) === String(user.id)) ||
          (bw.name && user?.name && bw.name.toLowerCase().trim() === user.name.toLowerCase().trim());

        if (isUser) {
          computedWickets += Number(bw.wickets) || 0;
          computedRunsConceded += Number(bw.runsConceded || bw.runs) || 0;
          const ovs = parseFloat(bw.overs || 0);
          computedOversBowled += ovs;
        }
      });

      // Fallback: Check overs ball events if cards were empty
      if (inn.overs && Array.isArray(inn.overs)) {
        inn.overs.forEach((ov) => {
          ov.balls?.forEach((ball) => {
            const isUserStriker =
              (ball.strikerId && user?.playerId && String(ball.strikerId) === String(user.playerId)) ||
              (ball.strikerId && user?.id && String(ball.strikerId) === String(user.id)) ||
              (ball.strikerName && user?.name && ball.strikerName.toLowerCase().trim() === user.name.toLowerCase().trim());

            const isUserBowler =
              (ball.bowlerId && user?.playerId && String(ball.bowlerId) === String(user.playerId)) ||
              (ball.bowlerId && user?.id && String(ball.bowlerId) === String(user.id)) ||
              (ball.bowlerName && user?.name && ball.bowlerName.toLowerCase().trim() === user.name.toLowerCase().trim());

            if (isUserStriker && battingList.length === 0) {
              if (ball.runsScored) computedRuns += ball.runsScored;
              if (ball.isLegalDelivery) computedBalls += 1;
            }

            if (isUserBowler && bowlingList.length === 0) {
              if (ball.isWicket && ball.wicketType !== 'run_out' && ball.wicketType !== 'retired_out' && ball.wicketType !== 'retired_hurt') {
                computedWickets += 1;
              }
              if (ball.totalBallRuns && ball.extraType !== 'bye' && ball.extraType !== 'legbye') {
                computedRunsConceded += ball.totalBallRuns;
              }
            }
          });
        });
      }
    });
  });

  const calcAvg = computedDismissals > 0 ? (computedRuns / computedDismissals).toFixed(1) : computedRuns > 0 ? `${computedRuns}.0` : '0.0';
  const calcSr = computedBalls > 0 ? ((computedRuns / computedBalls) * 100).toFixed(1) : '0.0';
  const calcEcon = computedOversBowled > 0 ? (computedRunsConceded / computedOversBowled).toFixed(2) : '0.00';

  const finalStats = {
    matches: playerMatches.length,
    runs: computedRuns,
    wickets: computedWickets,
    avg: calcAvg,
    sr: calcSr,
    economy: calcEcon,
    fifties: computedFifties,
    centuries: computedCenturies,
    highestScore: highestScoreVal > 0 ? highestScoreDisplay : '0'
  };

  const handleOpenEditModal = () => {
    if (!user) return;
    setEditName(user.name || '');
    setEditUsername(user.username || '');
    setUsernameStatus(null);
    setEditMobile(user.mobile || user.mobile_number || '');
    setEditEmail(user.email || '');
    setEditRole(user.role || 'All-rounder');
    setEditBattingStyle(user.battingStyle || 'Right-hand bat');
    setEditBowlingStyle(user.bowlingStyle || 'Right-arm fast-medium');
    setEditDob(user.dob || '1998-05-14');
    setShowEditModal(true);
  };

  const handleUsernameInputChange = async (val) => {
    setEditUsername(val);
    const clean = normalizeUsername(val);
    if (!clean) {
      setUsernameStatus(null);
      return;
    }
    if (clean.length < 3 || clean.length > 20) {
      setUsernameStatus({
        available: false,
        message: 'Username must be 3-20 characters long.'
      });
      return;
    }

    const isAvailLocal = isUsernameAvailableInStorage(clean, user?.id);
    if (!isAvailLocal) {
      setUsernameStatus({
        available: false,
        message: `Username "@${clean}" is already taken. Try another.`
      });
      return;
    }

    const res = await apiCheckUsername(clean, user?.id);
    if (res && res.available !== undefined) {
      setUsernameStatus({
        available: res.available,
        message: res.message || (res.available ? `Username "@${clean}" is available!` : `Username "@${clean}" is taken.`)
      });
    } else {
      setUsernameStatus({
        available: true,
        message: `Username "@${clean}" is available!`
      });
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!editName.trim() || !editMobile.trim()) {
      alert('Please fill in your Name and Mobile Number.');
      return;
    }

    if (usernameStatus && !usernameStatus.available) {
      alert(usernameStatus.message || 'Please choose an available username.');
      return;
    }

    const cleanUname = normalizeUsername(editUsername) || user.username || generateUniqueUsernameInStorage(editName);
    const playerId = user.playerId || generateUniquePlayerIdInStorage();

    const updatedUser = {
      ...user,
      name: editName.trim(),
      username: cleanUname,
      playerId,
      mobile: editMobile.trim(),
      mobile_number: editMobile.trim(),
      email: editEmail.trim(),
      role: editRole,
      battingStyle: editBattingStyle,
      bowlingStyle: editBowlingStyle,
      dob: editDob
    };

    saveUser(updatedUser);
    saveRegisteredUser(updatedUser);
    await apiUpdateProfile(updatedUser);

    if (onProfileUpdated) onProfileUpdated(updatedUser);
    if (onNotify) onNotify('👤 Profile Updated', 'Your profile details were saved successfully!');
    setShowEditModal(false);
  };

  const handleDirectRemovePhoto = () => {
    if (!user) return;
    const updatedUser = {
      ...user,
      profilePicUrl: null
    };
    saveUser(updatedUser);
    saveRegisteredUser(updatedUser);
    apiUpdateProfile(updatedUser);
    if (onProfileUpdated) onProfileUpdated(updatedUser);
    if (onNotify) onNotify('📸 Photo Removed', 'Profile picture removed.');
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      {/* Profile Header Card */}
      <div className="glass-panel p-6 rounded-2xl border border-yellow-500/30 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-yellow-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-6">
            {/* Avatar with Edit Camera & Remove Photo Overlay */}
            <div className="flex flex-col items-center space-y-2">
              <div className="relative group">
                <div className="w-28 h-28 rounded-full border-4 border-yellow-400 overflow-hidden shadow-2xl bg-emerald-950 flex items-center justify-center">
                  {user?.profilePicUrl ? (
                    <img
                      src={user.profilePicUrl}
                      alt={user.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-14 h-14 text-emerald-400" />
                  )}
                </div>
                <button
                  onClick={onOpenPhotoModal}
                  className="absolute bottom-0 right-0 p-2 rounded-full bg-yellow-400 text-emerald-950 shadow-lg hover:scale-110 transition-transform cursor-pointer"
                  title="Change Profile Picture"
                >
                  <Camera className="w-4 h-4" />
                </button>
              </div>

              {/* Quick Remove Photo Option if Pic Exists */}
              {user?.profilePicUrl && (
                <button
                  onClick={handleDirectRemovePhoto}
                  className="text-[10px] text-red-400 hover:text-red-300 font-bold flex items-center space-x-0.5 cursor-pointer underline"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Remove Photo</span>
                </button>
              )}
            </div>

            {/* User Bio info */}
            <div className="text-center sm:text-left space-y-1.5 flex-1">
              <div className="flex flex-col sm:flex-row sm:items-center sm:space-x-3">
                <h2 className="text-3xl font-extrabold text-white font-heading">{user?.name}</h2>
                <div className="flex items-center space-x-2 justify-center sm:justify-start mt-1 sm:mt-0">
                  <span className="px-3 py-1 rounded-full bg-emerald-900/80 border border-emerald-500/40 text-yellow-400 font-extrabold text-xs">
                    @{user?.username || 'user'}
                  </span>
                  <span className="inline-block px-3 py-1 rounded-full bg-yellow-400/20 border border-yellow-400/50 text-yellow-400 font-mono text-xs font-bold">
                    ID: {user?.playerId || 'CD100234'}
                  </span>
                </div>
              </div>

              <p className="text-emerald-300 font-semibold text-sm flex items-center justify-center sm:justify-start space-x-2">
                <Award className="w-4 h-4 text-yellow-400" />
                <span>{user?.role || 'All-rounder'}</span>
                <span>•</span>
                <span>{user?.battingStyle || 'Right-hand bat'}</span>
              </p>

              <p className="text-xs text-emerald-400">
                Bowling: <span className="text-white font-medium">{user?.bowlingStyle || 'Right-arm fast-medium'}</span>
              </p>

              <div className="pt-2 flex flex-wrap justify-center sm:justify-start gap-2">
                <span className="px-3 py-1 rounded-lg bg-emerald-900/60 text-xs text-emerald-200 border border-emerald-700/50 flex items-center space-x-1">
                  <span>📱</span>
                  <span>{user?.mobile || 'No Mobile Registered'}</span>
                </span>
                {user?.email && (
                  <span className="px-3 py-1 rounded-lg bg-emerald-900/60 text-xs text-emerald-200 border border-emerald-700/50 flex items-center space-x-1">
                    <span>✉️</span>
                    <span>{user.email}</span>
                  </span>
                )}
                {user?.dob && (
                  <span className="px-3 py-1 rounded-lg bg-emerald-900/60 text-xs text-emerald-200 border border-emerald-700/50 flex items-center space-x-1">
                    <span>🗓️</span>
                    <span>DOB: {user.dob}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Action Buttons: Edit Profile Details & Logout */}
          <div className="flex flex-col sm:flex-col gap-2 w-full sm:w-auto">
            <button
              onClick={handleOpenEditModal}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-500 text-emerald-950 font-extrabold text-xs shadow-lg hover:brightness-110 flex items-center justify-center space-x-2 transition-all cursor-pointer"
            >
              <Edit3 className="w-4 h-4" />
              <span>Edit Profile Details</span>
            </button>

            <button
              onClick={onLogout}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-red-950/80 text-red-300 border border-red-500/40 hover:bg-red-900 font-bold text-xs shadow-lg flex items-center justify-center space-x-2 transition-all cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-red-400" />
              <span>Logout User</span>
            </button>
          </div>
        </div>
      </div>

      {/* Career Statistics Summary (Matches Played) */}
      <div>
        <h3 className="text-xl font-bold text-white font-heading mb-4 flex items-center space-x-2">
          <Trophy className="w-5 h-5 text-yellow-400" />
          <span>Career Statistics</span>
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="glass-card p-4 rounded-xl text-center border border-emerald-600/30">
            <div className="text-xs text-emerald-400 uppercase font-semibold">Matches Played</div>
            <div className="text-3xl font-extrabold text-white font-heading mt-1">{finalStats.matches}</div>
          </div>

          <div className="glass-card p-4 rounded-xl text-center border border-yellow-500/30 bg-yellow-500/5">
            <div className="text-xs text-yellow-400 uppercase font-semibold">Total Runs</div>
            <div className="text-3xl font-extrabold text-yellow-400 font-heading mt-1">{finalStats.runs}</div>
          </div>

          <div className="glass-card p-4 rounded-xl text-center border border-emerald-600/30">
            <div className="text-xs text-emerald-400 uppercase font-semibold">Total Wickets</div>
            <div className="text-3xl font-extrabold text-white font-heading mt-1">{finalStats.wickets}</div>
          </div>

          <div className="glass-card p-4 rounded-xl text-center border border-emerald-600/30">
            <div className="text-xs text-emerald-400 uppercase font-semibold">Batting Average</div>
            <div className="text-3xl font-extrabold text-white font-heading mt-1">{finalStats.avg}</div>
          </div>

          <div className="glass-card p-4 rounded-xl text-center border border-emerald-600/30">
            <div className="text-xs text-emerald-400 uppercase font-semibold">Strike Rate</div>
            <div className="text-2xl font-bold text-emerald-200 mt-1">{finalStats.sr}</div>
          </div>

          <div className="glass-card p-4 rounded-xl text-center border border-emerald-600/30">
            <div className="text-xs text-emerald-400 uppercase font-semibold">Bowling Econ</div>
            <div className="text-2xl font-bold text-emerald-200 mt-1">{finalStats.economy}</div>
          </div>

          <div className="glass-card p-4 rounded-xl text-center border border-emerald-600/30">
            <div className="text-xs text-emerald-400 uppercase font-semibold">50s / 100s</div>
            <div className="text-2xl font-bold text-white mt-1">{finalStats.fifties} / {finalStats.centuries}</div>
          </div>

          <div className="glass-card p-4 rounded-xl text-center border border-emerald-600/30">
            <div className="text-xs text-emerald-400 uppercase font-semibold">Highest Score</div>
            <div className="text-2xl font-bold text-yellow-400 mt-1">{finalStats.highestScore}</div>
          </div>
        </div>
      </div>

      {/* 1. RECENT MATCH APPEARANCES (PARTICIPATED AS A PLAYER) */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold text-white font-heading flex items-center space-x-2">
            <Activity className="w-5 h-5 text-emerald-400" />
            <span>Recent Match Appearances</span>
          </h3>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800">
            {playerMatches.length} matches as player
          </span>
        </div>

        {playerMatches.length === 0 ? (
          <div className="glass-card p-8 rounded-2xl border border-emerald-800 text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-full bg-emerald-950 text-yellow-400 flex items-center justify-center border border-emerald-800">
              <Trophy className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-white font-heading">No Player Appearances Yet</h4>
            <p className="text-xs text-emerald-300 max-w-md mx-auto">
              Matches where you participate as an active player in Team A or Team B squad will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {playerMatches.slice(0, 5).map((match) => {
              const isCancelled = match.status === 'abandoned' || match.status === 'cancelled';
              const isCompleted = match.status === 'completed';
              const isLive = match.status === 'live';

              return (
                <div
                  key={match.id}
                  onClick={() => onSelectMatch && onSelectMatch(match)}
                  className="glass-card p-4 rounded-xl border border-emerald-700/40 flex items-center justify-between shadow-md cursor-pointer hover:border-yellow-400 hover:scale-[1.01] transition-all"
                >
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-white text-base font-heading">
                        {match.teamA?.name} vs {match.teamB?.name}
                      </span>
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-yellow-400/20 text-yellow-300 border border-yellow-400/40">
                        🏃 ACTIVE PLAYER
                      </span>
                    </div>
                    <div className="text-xs text-emerald-400">
                      {match.venue || 'Stadium'} • {match.date || 'Today'}
                    </div>
                  </div>

                  <div className="text-right">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        isLive
                          ? 'bg-red-600 text-white animate-pulse'
                          : isCompleted
                          ? 'bg-emerald-900/60 text-yellow-400 border border-yellow-500/30'
                          : isCancelled
                          ? 'bg-red-950 text-red-300 border border-red-500/40'
                          : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                      }`}
                    >
                      {match.status.toUpperCase()}
                    </span>
                    {match.result && (
                      <div className="text-xs text-emerald-300 mt-1">
                        {isCancelled ? match.result.margin || 'Match Cancelled' : `${match.result.winner} won`}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. YOUR ACTIVITY (HOSTED / CREATED MATCHES & TOURNAMENTS) */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold text-white font-heading flex items-center space-x-2">
            <Zap className="w-5 h-5 text-yellow-400" />
            <span>⚡ Your Activity (Hosted & Created)</span>
          </h3>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-yellow-400/10 text-yellow-400 border border-yellow-400/30">
            {createdMatches.length + createdTournaments.length} created item(s)
          </span>
        </div>

        {createdMatches.length === 0 && createdTournaments.length === 0 ? (
          <div className="glass-card p-8 rounded-2xl border border-emerald-800 text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-full bg-yellow-400/10 text-yellow-400 flex items-center justify-center border border-yellow-400/30">
              <Calendar className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-white font-heading">No Created Activity Yet</h4>
            <p className="text-xs text-emerald-300 max-w-md mx-auto">
              Matches or tournaments you create, schedule, or host as admin/scorer will appear here under your activity hub.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Created Matches List */}
            {createdMatches.map((match) => {
              const isAlsoPlayer = playerMatches.some((pm) => pm.id === match.id);
              const isCancelled = match.status === 'abandoned' || match.status === 'cancelled';
              const isCompleted = match.status === 'completed';
              const isLive = match.status === 'live';

              return (
                <div
                  key={`act_m_${match.id}`}
                  onClick={() => onSelectMatch && onSelectMatch(match)}
                  className="glass-card p-4 rounded-xl border border-yellow-500/30 flex items-center justify-between shadow-md cursor-pointer hover:border-yellow-400 hover:scale-[1.01] transition-all"
                >
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-white text-base font-heading">
                        {match.teamA?.name} vs {match.teamB?.name}
                      </span>
                      {isAlsoPlayer ? (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-emerald-400/20 text-emerald-300 border border-emerald-400/40">
                          🎯 CREATED & PLAYED
                        </span>
                      ) : (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-yellow-400/20 text-yellow-300 border border-yellow-400/40">
                          📋 CREATED / HOSTED
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-emerald-400 flex items-center space-x-2">
                      <span>{match.totalOvers} Overs • {match.venue || 'Stadium'}</span>
                      <span>•</span>
                      <span>{match.date || 'Today'}</span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        isLive
                          ? 'bg-red-600 text-white animate-pulse'
                          : isCompleted
                          ? 'bg-emerald-900/60 text-yellow-400 border border-yellow-500/30'
                          : isCancelled
                          ? 'bg-red-950 text-red-300 border border-red-500/40'
                          : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                      }`}
                    >
                      {match.status.toUpperCase()}
                    </span>
                    {match.result && (
                      <div className="text-xs text-emerald-300 mt-1">
                        {isCancelled ? match.result.margin || 'Match Cancelled' : `${match.result.winner} won`}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Created Tournaments List */}
            {createdTournaments.map((trn) => (
              <div key={`act_t_${trn.id}`} className="glass-card p-4 rounded-xl border border-yellow-500/30 flex items-center justify-between shadow-md">
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-white text-base font-heading">
                      🏆 {trn.name}
                    </span>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/40">
                      🏆 HOSTED TOURNAMENT
                    </span>
                  </div>
                  <div className="text-xs text-emerald-400">
                    {trn.teams?.length || 0} Teams • {trn.matchType} • {trn.totalOvers} Overs
                  </div>
                </div>

                <div className="text-right">
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-yellow-400/20 text-yellow-300 border border-yellow-400/40 uppercase">
                    {trn.status || 'UPCOMING'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* EDIT PROFILE DETAILS MODAL */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-lg p-6 glass-panel rounded-3xl border border-yellow-500/40 space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between border-b border-emerald-800 pb-3">
              <div className="flex items-center space-x-2">
                <Edit3 className="w-5 h-5 text-yellow-400" />
                <h3 className="text-lg font-extrabold text-white font-heading">Edit Profile Details</h3>
              </div>
              <button
                onClick={() => setShowEditModal(false)}
                className="p-1 rounded-lg text-emerald-400 hover:text-white hover:bg-emerald-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Full Name */}
                <div>
                  <label className="block text-emerald-200 font-semibold mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-emerald-950 text-white border border-emerald-700/60 focus:border-yellow-400 outline-none"
                  />
                </div>

                {/* Unique Username Field with Real-Time Availability */}
                <div>
                  <label className="block text-emerald-200 font-semibold mb-1 flex items-center space-x-1">
                    <AtSign className="w-3.5 h-3.5 text-yellow-400" />
                    <span>Unique Username *</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editUsername}
                    onChange={(e) => handleUsernameInputChange(e.target.value)}
                    placeholder="Enter username"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-emerald-950 text-white border border-emerald-700/60 focus:border-yellow-400 outline-none font-bold"
                  />
                  {usernameStatus && (
                    <p
                      className={`text-[11px] mt-1 font-semibold ${
                        usernameStatus.available ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {usernameStatus.available ? '🟢 ' : '🔴 '}
                      {usernameStatus.message}
                    </p>
                  )}
                </div>

                {/* Mobile Number */}
                <div>
                  <label className="block text-emerald-200 font-semibold mb-1">Mobile Number *</label>
                  <input
                    type="text"
                    required
                    value={editMobile}
                    onChange={(e) => setEditMobile(e.target.value)}
                    placeholder="Enter mobile number"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-emerald-950 text-white border border-emerald-700/60 focus:border-yellow-400 outline-none"
                  />
                </div>

                {/* Email Address */}
                <div>
                  <label className="block text-emerald-200 font-semibold mb-1">Email Address</label>
                  <input
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    placeholder="Enter email address"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-emerald-950 text-white border border-emerald-700/60 focus:border-yellow-400 outline-none"
                  />
                </div>

                {/* Playing Role */}
                <div>
                  <label className="block text-emerald-200 font-semibold mb-1">Playing Role</label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-emerald-950 text-white border border-emerald-700/60 focus:border-yellow-400 outline-none cursor-pointer"
                  >
                    <option value="All-rounder">All-rounder</option>
                    <option value="Batter">Batter</option>
                    <option value="Bowler">Bowler</option>
                    <option value="Wicketkeeper">Wicketkeeper</option>
                  </select>
                </div>

                {/* Batting Style */}
                <div>
                  <label className="block text-emerald-200 font-semibold mb-1">Batting Style</label>
                  <select
                    value={editBattingStyle}
                    onChange={(e) => setEditBattingStyle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-emerald-950 text-white border border-emerald-700/60 focus:border-yellow-400 outline-none cursor-pointer"
                  >
                    <option value="Right-hand bat">Right-hand bat</option>
                    <option value="Left-hand bat">Left-hand bat</option>
                  </select>
                </div>

                {/* Bowling Style */}
                <div>
                  <label className="block text-emerald-200 font-semibold mb-1">Bowling Style</label>
                  <select
                    value={editBowlingStyle}
                    onChange={(e) => setEditBowlingStyle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-emerald-950 text-white border border-emerald-700/60 focus:border-yellow-400 outline-none cursor-pointer"
                  >
                    <option value="Right-arm fast-medium">Right-arm fast-medium</option>
                    <option value="Right-arm fast">Right-arm fast</option>
                    <option value="Right-arm offbreak">Right-arm offbreak</option>
                    <option value="Right-arm legbreak">Right-arm legbreak</option>
                    <option value="Left-arm fast">Left-arm fast</option>
                    <option value="Slow left-arm orthodox">Slow left-arm orthodox</option>
                    <option value="Left-arm chinaman">Left-arm chinaman</option>
                    <option value="None">None</option>
                  </select>
                </div>

                {/* Date of Birth */}
                <div>
                  <label className="block text-emerald-200 font-semibold mb-1">Date of Birth</label>
                  <input
                    type="date"
                    value={editDob}
                    onChange={(e) => setEditDob(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-emerald-950 text-white border border-emerald-700/60 focus:border-yellow-400 outline-none"
                  />
                </div>
              </div>

              <div className="flex space-x-3 pt-3 border-t border-emerald-800">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="w-1/3 py-3 rounded-xl bg-emerald-900/80 hover:bg-emerald-800 text-emerald-200 font-bold text-xs cursor-pointer border border-emerald-700/50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-2/3 py-3 rounded-xl bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-600 hover:brightness-110 text-emerald-950 font-extrabold text-xs shadow-lg cursor-pointer flex items-center justify-center space-x-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
