import React, { useState, useEffect } from 'react';
import { LogOut } from 'lucide-react';
import { IntroCanvas } from './components/3d/IntroCanvas';
import { AuthPage } from './components/auth/AuthPage';
import { Header } from './components/dashboard/Header';
import { MatchesTab } from './components/dashboard/MatchesTab';
import { ScheduledMatchesTab } from './components/dashboard/ScheduledMatchesTab';
import { MatchSetupWizard } from './components/matchSetup/MatchSetupWizard';
import { LiveScoringScreen } from './components/scoring/LiveScoringScreen';
import { MatchScorecard } from './components/scorecard/MatchScorecard';
import { TournamentDashboard } from './components/tournament/TournamentDashboard';
import { HostTournamentModal } from './components/tournament/HostTournamentModal';
import { ProfileView } from './components/profile/ProfileView';
import { ProfilePictureModal } from './components/profile/ProfilePictureModal';
import { ToastNotification } from './components/common/ToastNotification';
import {
  getStoredUser,
  getStoredMatches,
  getStoredTournaments,
  getStoredSavedMatchIds,
  saveUser,
  saveMatch,
  saveMatches,
  saveTournament,
  clearStoredUser
} from './services/storage';
import {
  apiFetchMatches,
  apiCreateMatch,
  apiUpdateMatch,
  apiDeleteMatch,
  apiFetchTournaments,
  apiCreateTournament,
  socket
} from './services/api';

export function App() {
  const [show3DIntro, setShow3DIntro] = useState(true);
  const [currentUser, setCurrentUser] = useState(getStoredUser());
  const [activeTab, setActiveTab] = useState('matches'); // 'matches' | 'live' | 'scheduled' | 'tournaments' | 'saved' | 'profile'
  const [selectedTournamentId, setSelectedTournamentId] = useState(null);

  // Data state - starts clean
  const [matches, setMatches] = useState(getStoredMatches());
  const [tournaments, setTournaments] = useState(getStoredTournaments());

  // Toast Popup Notification State
  const [activeToast, setActiveToast] = useState(null);

  // Functional Notifications State
  const [notifications, setNotifications] = useState([
    {
      id: 'n_1',
      title: '⚡ Welcome to CricDrive!',
      message: 'Create or join live matches, schedule fixtures, and score ball-by-ball in real-time.',
      time: 'Just now',
      read: false
    }
  ]);

  // Views state
  const [activeScoringMatch, setActiveScoringMatch] = useState(null);
  const [selectedViewMatch, setSelectedViewMatch] = useState(null);

  // Modals state
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [showMatchWizard, setShowMatchWizard] = useState(false);
  const [wizardInitialConfig, setWizardInitialConfig] = useState(null);
  const [showHostTrnModal, setShowHostTrnModal] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const addNotification = (title, message) => {
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newNotif = {
      id: `notif_${Date.now()}_${Math.random()}`,
      title,
      message,
      time: timeStr,
      read: false
    };

    setNotifications((prev) => [newNotif, ...prev]);
    setActiveToast(newNotif);
  };

  const handleClearNotifications = () => {
    setNotifications([]);
  };

  const handleMarkNotificationRead = (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  // Load backend data & setup Socket.IO real-time listeners on mount & when user logs in
  const syncBackendData = async () => {
    const serverMatches = await apiFetchMatches();
    if (serverMatches && Array.isArray(serverMatches)) {
      setMatches(serverMatches);
    } else {
      setMatches(getStoredMatches());
    }

    const serverTrns = await apiFetchTournaments();
    if (serverTrns && Array.isArray(serverTrns)) {
      setTournaments(serverTrns);
    } else {
      setTournaments(getStoredTournaments());
    }
  };

  useEffect(() => {
    syncBackendData();

    socket.on('score_update', ({ updatedMatch }) => {
      if (updatedMatch) {
        setMatches((prev) => {
          const idx = prev.findIndex((m) => m.id === updatedMatch.id);
          if (idx >= 0) {
            const list = [...prev];
            list[idx] = updatedMatch;
            return list;
          }
          return [updatedMatch, ...prev];
        });

        if (activeScoringMatch?.id === updatedMatch.id) {
          setActiveScoringMatch(updatedMatch);
        }
      }
    });

    return () => {
      socket.off('score_update');
    };
  }, [currentUser]);

  // 1. Render 3D Cinematic Intro Canvas
  if (show3DIntro) {
    return <IntroCanvas onComplete={() => setShow3DIntro(false)} />;
  }

  // 2. Auth Gate: If user is not logged in, render Auth Login/Signup Page
  if (!currentUser) {
    return (
      <AuthPage
        onAuthSuccess={(user) => {
          setCurrentUser(user);
          saveUser(user);
          syncBackendData();
          addNotification('👤 Account Authenticated', `Welcome back, ${user.name}!`);
        }}
      />
    );
  }

  // Handle Match Created via Wizard
  const handleMatchCreated = async (newMatch) => {
    const taggedMatch = {
      ...newMatch,
      creatorMobile: currentUser.mobile,
      userId: currentUser.id
    };

    saveMatch(taggedMatch);
    setMatches((prev) => [
      taggedMatch,
      ...prev.filter((m) => m.id !== taggedMatch.id && m.id !== taggedMatch.scheduledMatchId)
    ]);
    setShowMatchWizard(false);
    setWizardInitialConfig(null);
    setActiveScoringMatch(taggedMatch);
    addNotification('⚡ Match Started', `${taggedMatch.teamA.name} vs ${taggedMatch.teamB.name} is now LIVE!`);
    await apiCreateMatch(taggedMatch);
    if (taggedMatch.scheduledMatchId) {
      await apiDeleteMatch(taggedMatch.scheduledMatchId);
    }
  };

  // Scheduled Match Handlers
  const handleSaveScheduledMatch = async (scheduledMatch) => {
    const taggedMatch = {
      ...scheduledMatch,
      creatorMobile: currentUser.mobile,
      userId: currentUser.id
    };
    saveMatch(taggedMatch);
    setMatches((prev) => [taggedMatch, ...prev.filter((m) => m.id !== taggedMatch.id)]);
    await apiCreateMatch(taggedMatch);
  };

  // When starting a scheduled match, launch Match Setup Wizard so user follows all setup steps
  const handleStartScheduledMatch = (scheduledMatch) => {
    setWizardInitialConfig({
      scheduledMatchId: scheduledMatch.id,
      team1Name: scheduledMatch.teamA?.name || '',
      team2Name: scheduledMatch.teamB?.name || '',
      totalOvers: scheduledMatch.totalOvers || 20,
      venue: scheduledMatch.venue || ''
    });
    setShowMatchWizard(true);
  };

  const handleCancelScheduledMatch = async (matchId) => {
    const updatedList = matches.filter((m) => m.id !== matchId);
    setMatches(updatedList);
    saveMatches(updatedList);
    await apiDeleteMatch(matchId);
    addNotification('❌ Scheduled Match Cancelled', 'The scheduled match was cancelled successfully.');
  };

  const handleDeleteMatch = async (matchId) => {
    if (!window.confirm('Are you sure you want to permanently delete this match?')) return;
    const updatedList = matches.filter((m) => m.id !== matchId);
    setMatches(updatedList);
    saveMatches(updatedList);
    await apiDeleteMatch(matchId);
    addNotification('🗑️ Match Deleted', 'The match was permanently removed.');
  };

  // Handle Ball-by-ball Scoring Update
  const handleUpdateMatch = async (updatedMatch) => {
    const taggedMatch = {
      ...updatedMatch,
      creatorMobile: updatedMatch.creatorMobile || currentUser.mobile,
      userId: updatedMatch.userId || currentUser.id
    };
    saveMatch(taggedMatch);
    setMatches((prev) => prev.map((m) => (m.id === taggedMatch.id ? taggedMatch : m)));
    
    if (taggedMatch.status === 'live') {
      setActiveScoringMatch(taggedMatch);
    } else {
      setActiveScoringMatch(null);
    }

    await apiUpdateMatch(taggedMatch);

    if (taggedMatch.status === 'completed' || taggedMatch.status === 'abandoned' || taggedMatch.status === 'cancelled') {
      if (taggedMatch.scheduledMatchId) {
        setMatches((prev) => prev.filter((m) => m.id !== taggedMatch.scheduledMatchId));
        await apiDeleteMatch(taggedMatch.scheduledMatchId);
      }
      if (taggedMatch.status === 'completed') {
        const winnerName = taggedMatch.result?.winner;
        const marginStr = taggedMatch.result?.margin;
        addNotification('🏆 Match Completed', `${winnerName} won by ${marginStr}`);
      }

      setTournaments((prevTrns) =>
        prevTrns.map((trn) => {
          const fixIdx = trn.fixtures?.findIndex(
            (f) =>
              (f.id && f.id === taggedMatch.fixtureId) ||
              (f.teamA === taggedMatch.teamA.name && f.teamB === taggedMatch.teamB.name) ||
              (f.teamA === taggedMatch.teamB.name && f.teamB === taggedMatch.teamA.name)
          );

          if (fixIdx !== undefined && fixIdx >= 0) {
            const updatedFixtures = [...trn.fixtures];
            updatedFixtures[fixIdx] = {
              ...updatedFixtures[fixIdx],
              status: 'completed',
              result: `${winnerName} won by ${marginStr}`
            };
            const updatedTrn = { ...trn, fixtures: updatedFixtures };
            saveTournament(updatedTrn);
            return updatedTrn;
          }
          return trn;
        })
      );
    }
  };

  const handleStartRematch = (oldMatch) => {
    const config = {
      team1Name: oldMatch.teamA.name,
      team2Name: oldMatch.teamB.name,
      totalOvers: oldMatch.totalOvers,
      venue: oldMatch.venue
    };
    setSelectedViewMatch(null);
    setWizardInitialConfig(config);
    setShowMatchWizard(true);
  };

  const handleReopenLiveMatch = (cancelledMatch) => {
    const restoredMatch = {
      ...cancelledMatch,
      status: 'live',
      result: null
    };
    saveMatch(restoredMatch);
    setMatches((prev) => prev.map((m) => (m.id === restoredMatch.id ? restoredMatch : m)));
    setSelectedViewMatch(null);
    setActiveScoringMatch(restoredMatch);
    addNotification('🔄 Match Restored', 'Match un-cancelled and resumed successfully!');
  };

  const handleTournamentCreated = (newTrn) => {
    const taggedTrn = {
      ...newTrn,
      creatorMobile: currentUser.mobile,
      userId: currentUser.id
    };
    saveTournament(taggedTrn);
    setTournaments((prev) => [taggedTrn, ...prev]);
    setSelectedTournamentId(taggedTrn.id);
    setActiveTab('tournaments');
    addNotification('🏆 Tournament Created', `${taggedTrn.name} has been published successfully.`);
    apiCreateTournament(taggedTrn);
  };

  const handleUpdateTournament = (updatedTrn) => {
    const taggedTrn = {
      ...updatedTrn,
      creatorMobile: updatedTrn.creatorMobile || currentUser.mobile,
      userId: updatedTrn.userId || currentUser.id
    };
    saveTournament(taggedTrn);
    setTournaments((prev) => prev.map((t) => (t.id === taggedTrn.id ? taggedTrn : t)));
    addNotification('⚙️ Tournament Updated', `${taggedTrn.name} configuration updated.`);
  };

  const handleStartMatchForTournament = ({ teamA, teamB, totalOvers, venue }) => {
    setWizardInitialConfig({
      team1Name: teamA,
      team2Name: teamB,
      totalOvers,
      venue
    });
    setShowMatchWizard(true);
  };

  const handlePromptLogout = () => {
    setShowLogoutModal(true);
  };

  const handleConfirmLogout = () => {
    setShowLogoutModal(false);
    clearStoredUser();
    setCurrentUser(null);
    addNotification('👋 Logged Out', 'You have been logged out successfully.');
  };

  return (
    <div className="min-h-screen bg-[#071711] text-white flex flex-col selection:bg-yellow-400 selection:text-emerald-950">
      {/* Real-time Toast Banner Popup Notification */}
      <ToastNotification toast={activeToast} onClose={() => setActiveToast(null)} />

      {/* Top Navigation Header */}
      <Header
        user={currentUser}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onStartMatch={() => {
          setWizardInitialConfig(null);
          setShowMatchWizard(true);
        }}
        onScheduleMatch={() => setActiveTab('scheduled')}
        onHostTournament={() => setShowHostTrnModal(true)}
        onOpenAuth={() => setCurrentUser(null)}
        onLogout={handlePromptLogout}
        notifications={notifications}
        onClearNotifications={handleClearNotifications}
        onMarkNotificationRead={handleMarkNotificationRead}
      />

      {/* Main App Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* VIEW 1: Live Ball-by-Ball Scoring Screen */}
        {activeScoringMatch ? (
          <LiveScoringScreen
            match={activeScoringMatch}
            onUpdateMatch={handleUpdateMatch}
            onFinishMatch={() => {
              setSelectedViewMatch(activeScoringMatch);
              setActiveScoringMatch(null);
              setActiveTab('matches');
            }}
            onExitToDashboard={() => {
              setActiveScoringMatch(null);
              setActiveTab('matches');
            }}
          />
        ) : selectedViewMatch ? (
          /* VIEW 2: Detailed Match Scorecard */
          <MatchScorecard
            match={selectedViewMatch}
            onBack={() => {
              setSelectedViewMatch(null);
              setActiveTab('matches');
            }}
            onReopenLiveMatch={handleReopenLiveMatch}
            onRematch={handleStartRematch}
            onNotify={(title, msg) => addNotification(title, msg)}
          />
        ) : showMatchWizard ? (
          /* VIEW 3: Match Setup Wizard */
          <MatchSetupWizard
            initialConfig={wizardInitialConfig}
            onCancel={() => {
              setShowMatchWizard(false);
              setWizardInitialConfig(null);
            }}
            onMatchCreated={handleMatchCreated}
          />
        ) : (
          /* VIEW 4: Main Tabs (Matches / Live / Scheduled / Tournaments / Saved / Profile) */
          <>
            {activeTab === 'matches' && (
              <MatchesTab
                matches={matches}
                tournaments={tournaments}
                onSelectMatch={(m) => {
                  if (m.status === 'live') {
                    setActiveScoringMatch(m);
                  } else {
                    setSelectedViewMatch(m);
                  }
                }}
                onSelectTournamentCard={(trn) => {
                  setSelectedTournamentId(trn.id);
                  setActiveTab('tournaments');
                }}
                onStartScoring={() => {
                  setWizardInitialConfig(null);
                  setShowMatchWizard(true);
                }}
                onHostTournament={() => setShowHostTrnModal(true)}
                onRematch={handleStartRematch}
                onDeleteMatch={handleDeleteMatch}
              />
            )}

            {activeTab === 'live' && (
              <MatchesTab
                matches={matches.filter((m) => m.status === 'live')}
                tournaments={tournaments}
                onSelectMatch={(m) => setActiveScoringMatch(m)}
                onSelectTournamentCard={(trn) => {
                  setSelectedTournamentId(trn.id);
                  setActiveTab('tournaments');
                }}
                onStartScoring={() => {
                  setWizardInitialConfig(null);
                  setShowMatchWizard(true);
                }}
                onHostTournament={() => setShowHostTrnModal(true)}
                onRematch={handleStartRematch}
                onDeleteMatch={handleDeleteMatch}
              />
            )}

            {activeTab === 'scheduled' && (
              <ScheduledMatchesTab
                matches={matches}
                onStartScheduledMatch={handleStartScheduledMatch}
                onCancelScheduledMatch={handleCancelScheduledMatch}
                onSaveScheduledMatch={handleSaveScheduledMatch}
                onNotify={addNotification}
              />
            )}

            {activeTab === 'tournaments' && (
              <TournamentDashboard
                tournaments={tournaments}
                selectedTournamentId={selectedTournamentId}
                onSelectTournament={(trn) => setSelectedTournamentId(trn.id)}
                onCreateNew={() => setShowHostTrnModal(true)}
                onUpdateTournament={handleUpdateTournament}
                onStartMatchForTournament={handleStartMatchForTournament}
              />
            )}

            {activeTab === 'cancelled' && (
              <MatchesTab
                matches={matches.filter((m) => m.status === 'abandoned' || m.status === 'cancelled')}
                tournaments={tournaments}
                onSelectMatch={(m) => setSelectedViewMatch(m)}
                onSelectTournamentCard={(trn) => {
                  setSelectedTournamentId(trn.id);
                  setActiveTab('tournaments');
                }}
                onStartScoring={() => {
                  setWizardInitialConfig(null);
                  setShowMatchWizard(true);
                }}
                onHostTournament={() => setShowHostTrnModal(true)}
                onRematch={handleStartRematch}
                onDeleteMatch={handleDeleteMatch}
              />
            )}

            {activeTab === 'saved' && (
              <MatchesTab
                matches={matches.filter((m) => m.isSaved || getStoredSavedMatchIds().includes(m.id))}
                tournaments={tournaments}
                onSelectMatch={(m) => setSelectedViewMatch(m)}
                onSelectTournamentCard={(trn) => {
                  setSelectedTournamentId(trn.id);
                  setActiveTab('tournaments');
                }}
                onStartScoring={() => {
                  setWizardInitialConfig(null);
                  setShowMatchWizard(true);
                }}
                onHostTournament={() => setShowHostTrnModal(true)}
                onRematch={handleStartRematch}
                onDeleteMatch={handleDeleteMatch}
              />
            )}

            {activeTab === 'profile' && (
              <ProfileView
                user={currentUser}
                onOpenPhotoModal={() => setShowPhotoModal(true)}
                matches={matches}
                tournaments={tournaments}
                onLogout={handlePromptLogout}
                onNotify={addNotification}
                onSelectMatch={(m) => setSelectedViewMatch(m)}
                onProfileUpdated={(updatedUser) => {
                  setCurrentUser(updatedUser);
                  saveUser(updatedUser);
                }}
              />
            )}
          </>
        )}
      </main>

      {/* Global Modals */}
      <ProfilePictureModal
        isOpen={showPhotoModal}
        onClose={() => setShowPhotoModal(false)}
        user={currentUser}
        onProfileUpdated={(updatedUser) => {
          setCurrentUser(updatedUser);
          saveUser(updatedUser);
        }}
      />

      <HostTournamentModal
        isOpen={showHostTrnModal}
        onClose={() => setShowHostTrnModal(false)}
        onTournamentCreated={handleTournamentCreated}
      />

      {/* CONFIRMATION LOGOUT MODAL */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-sm p-6 glass-panel rounded-3xl border border-yellow-500/40 space-y-4 text-center shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-red-500/20 text-red-400 flex items-center justify-center mx-auto border border-red-500/40 shadow-inner">
              <LogOut className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-white font-heading">Confirm Logout</h3>
            <p className="text-xs text-emerald-200 leading-relaxed font-medium">
              Are you sure you want to log out of CricDrive? All your match records, saved scorecards, and tournament details are safely preserved in your account.
            </p>
            <div className="flex space-x-3 pt-2">
              <button
                onClick={() => setShowLogoutModal(false)}
                className="w-1/2 py-3 rounded-xl bg-emerald-900/80 hover:bg-emerald-800 text-emerald-200 font-bold text-xs cursor-pointer border border-emerald-700/50"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmLogout}
                className="w-1/2 py-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-700 hover:brightness-110 text-white font-extrabold text-xs shadow-lg cursor-pointer"
              >
                Yes, Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
