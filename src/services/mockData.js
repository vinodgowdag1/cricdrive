// Mock initial data for CricDrive

export const INITIAL_USER = {
  id: 'usr_1001',
  playerId: 'CD100234',
  mobile: '+919876543210',
  name: 'Vinod Gowda',
  email: 'vinod@cricdrive.com',
  dob: '1998-05-14',
  role: 'All-rounder',
  battingStyle: 'Right-hand bat',
  bowlingStyle: 'Right-arm fast-medium',
  profilePicUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
  careerStats: {
    matches: 24,
    runs: 684,
    wickets: 28,
    avg: 38.0,
    sr: 142.5,
    economy: 7.2,
    centuries: 1,
    fifties: 4,
    fiveWicketHauls: 1,
    bestBowling: '5/18',
    highestScore: 104
  }
};

export const SAMPLE_PLAYERS = [
  INITIAL_USER,
  {
    id: 'usr_1002',
    playerId: 'CD100235',
    mobile: '+919876543211',
    name: 'Rohit Sharma',
    role: 'Batter',
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm offbreak',
    profilePicUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
    careerStats: { matches: 45, runs: 1820, wickets: 2, avg: 43.3, sr: 138.2, economy: 8.1, centuries: 3, fifties: 12, fiveWicketHauls: 0 }
  },
  {
    id: 'usr_1003',
    playerId: 'CD100236',
    mobile: '+919876543212',
    name: 'Virat Kohli',
    role: 'Batter',
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm medium',
    profilePicUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
    careerStats: { matches: 50, runs: 2150, wickets: 4, avg: 51.2, sr: 135.8, economy: 7.8, centuries: 5, fifties: 15, fiveWicketHauls: 0 }
  },
  {
    id: 'usr_1004',
    playerId: 'CD100237',
    mobile: '+919876543213',
    name: 'Jasprit Bumrah',
    role: 'Bowler',
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm fast',
    profilePicUrl: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=400&q=80',
    careerStats: { matches: 40, runs: 120, wickets: 68, avg: 14.5, sr: 95.0, economy: 6.1, centuries: 0, fifties: 0, fiveWicketHauls: 3 }
  },
  {
    id: 'usr_1005',
    playerId: 'CD100238',
    mobile: '+919876543214',
    name: 'Hardik Pandya',
    role: 'All-rounder',
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm fast-medium',
    profilePicUrl: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=400&q=80',
    careerStats: { matches: 38, runs: 950, wickets: 34, avg: 31.6, sr: 148.0, economy: 7.9, centuries: 1, fifties: 5, fiveWicketHauls: 1 }
  },
  {
    id: 'usr_1006',
    playerId: 'CD100239',
    mobile: '+919876543215',
    name: 'KL Rahul',
    role: 'Wicketkeeper',
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'None',
    profilePicUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80',
    careerStats: { matches: 35, runs: 1120, wickets: 0, avg: 37.3, sr: 132.4, economy: 0, centuries: 2, fifties: 7, fiveWicketHauls: 0 }
  },
  {
    id: 'usr_1007',
    playerId: 'CD100240',
    mobile: '+919876543216',
    name: 'Ravindra Jadeja',
    role: 'All-rounder',
    battingStyle: 'Left-hand bat',
    bowlingStyle: 'Slow left-arm orthodox',
    profilePicUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80',
    careerStats: { matches: 42, runs: 810, wickets: 45, avg: 29.0, sr: 135.0, economy: 6.8, centuries: 0, fifties: 4, fiveWicketHauls: 2 }
  },
  {
    id: 'usr_1008',
    playerId: 'CD100241',
    mobile: '+919876543217',
    name: 'Rashid Khan',
    role: 'Bowler',
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm legbreak',
    profilePicUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=400&q=80',
    careerStats: { matches: 39, runs: 340, wickets: 62, avg: 16.2, sr: 152.0, economy: 6.4, centuries: 0, fifties: 1, fiveWicketHauls: 2 }
  }
];

export const MOCK_TOURNAMENTS = [
  {
    id: 'trn_101',
    name: 'CricDrive Premier Super League 2026',
    format: 'League+Playoffs',
    matchType: 'T20',
    totalOvers: 20,
    logoUrl: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=200&q=80',
    venue: 'M. Chinnaswamy Stadium, Bengaluru',
    startDate: '2026-08-20',
    endDate: '2026-09-10',
    status: 'ongoing',
    teams: [
      { id: 'tm_1', name: 'Bengaluru Strikers', code: 'BST', logo: '⚡' },
      { id: 'tm_2', name: 'Mumbai Titans', code: 'MTI', logo: '🛡️' },
      { id: 'tm_3', name: 'Chennai Kings', code: 'CKI', logo: '🦁' },
      { id: 'tm_4', name: 'Delhi Capitals', code: 'DCA', logo: '🦅' }
    ],
    pointsTable: [
      { teamId: 'tm_1', teamName: 'Bengaluru Strikers', played: 3, won: 2, lost: 1, tied: 0, nrr: '+0.850', points: 4 },
      { teamId: 'tm_2', teamName: 'Mumbai Titans', played: 3, won: 2, lost: 1, tied: 0, nrr: '+0.420', points: 4 },
      { teamId: 'tm_3', teamName: 'Chennai Kings', played: 3, won: 1, lost: 2, tied: 0, nrr: '-0.150', points: 2 },
      { teamId: 'tm_4', teamName: 'Delhi Capitals', played: 3, won: 1, lost: 2, tied: 0, nrr: '-1.120', points: 2 }
    ]
  }
];

export const SAMPLE_LIVE_MATCH = {
  id: 'match_live_99',
  tournamentId: 'trn_101',
  matchType: 'T20',
  totalOvers: 20,
  venue: 'M. Chinnaswamy Stadium, Bengaluru',
  date: '2026-08-25',
  status: 'live',
  teamA: {
    id: 'tm_1',
    name: 'Bengaluru Strikers',
    code: 'BST',
    logo: '⚡',
    playingXI: [SAMPLE_PLAYERS[0], SAMPLE_PLAYERS[1], SAMPLE_PLAYERS[4], SAMPLE_PLAYERS[5]]
  },
  teamB: {
    id: 'tm_2',
    name: 'Mumbai Titans',
    code: 'MTI',
    logo: '🛡️',
    playingXI: [SAMPLE_PLAYERS[2], SAMPLE_PLAYERS[3], SAMPLE_PLAYERS[6], SAMPLE_PLAYERS[7]]
  },
  toss: {
    winner: 'Bengaluru Strikers',
    decision: 'bat'
  },
  rules: {
    powerplayOvers: 6,
    freeHitOnNoBall: true,
    wideRunValue: 1,
    noBallRunValue: 1,
    maxOversPerBowler: 4
  },
  officials: {
    scorerName: 'Vinod Gowda',
    umpire1: 'K. Ananthapadmanabhan',
    umpire2: 'Nitin Menon'
  },
  drsReviewsRemaining: {
    teamA: 2,
    teamB: 2
  },
  currentInningsIndex: 1, // 2nd Innings live!
  innings: [
    {
      inningsNumber: 1,
      battingTeam: 'Bengaluru Strikers',
      bowlingTeam: 'Mumbai Titans',
      totalRuns: 178,
      totalWickets: 5,
      oversBowled: 20.0,
      isCompleted: true,
      fallOfWickets: [
        { wicketNum: 1, runs: 42, over: 4.3, batterOut: 'Rohit Sharma' },
        { wicketNum: 2, runs: 95, over: 11.2, batterOut: 'KL Rahul' },
        { wicketNum: 3, runs: 140, over: 16.1, batterOut: 'Hardik Pandya' }
      ],
      extras: { wides: 6, noballs: 2, byes: 1, legbyes: 3, penalty: 0 },
      battingCard: [
        { playerId: 'CD100234', name: 'Vinod Gowda', runs: 64, balls: 38, fours: 6, sixes: 3, sr: 168.4, howOut: 'Not Out' },
        { playerId: 'CD100235', name: 'Rohit Sharma', runs: 28, balls: 18, fours: 4, sixes: 1, sr: 155.5, howOut: 'c Virat b Bumrah' },
        { playerId: 'CD100238', name: 'Hardik Pandya', runs: 45, balls: 24, fours: 3, sixes: 3, sr: 187.5, howOut: 'b Rashid Khan' },
        { playerId: 'CD100239', name: 'KL Rahul', runs: 32, balls: 26, fours: 3, sixes: 0, sr: 123.0, howOut: 'lbw b Jadeja' }
      ],
      bowlingCard: [
        { playerId: 'CD100237', name: 'Jasprit Bumrah', overs: 4, maidens: 0, runs: 28, wickets: 2, economy: 7.0 },
        { playerId: 'CD100241', name: 'Rashid Khan', overs: 4, maidens: 0, runs: 34, wickets: 2, economy: 8.5 },
        { playerId: 'CD100240', name: 'Ravindra Jadeja', overs: 4, maidens: 0, runs: 42, wickets: 1, economy: 10.5 }
      ]
    },
    {
      inningsNumber: 2,
      battingTeam: 'Mumbai Titans',
      bowlingTeam: 'Bengaluru Strikers',
      totalRuns: 142,
      totalWickets: 3,
      oversBowled: 15.4,
      isCompleted: false,
      target: 179,
      strikerId: 'CD100236', // Virat Kohli
      nonStrikerId: 'CD100240', // Ravindra Jadeja
      currentBowlerId: 'CD100234', // Vinod Gowda
      isFreeHit: false,
      fallOfWickets: [
        { wicketNum: 1, runs: 30, over: 3.2, batterOut: 'Fakhar' },
        { wicketNum: 2, runs: 88, over: 9.5, batterOut: 'Gill' }
      ],
      extras: { wides: 4, noballs: 1, byes: 0, legbyes: 2, penalty: 0 },
      battingCard: [
        { playerId: 'CD100236', name: 'Virat Kohli', runs: 72, balls: 46, fours: 7, sixes: 2, sr: 156.5, howOut: 'Not Out' },
        { playerId: 'CD100240', name: 'Ravindra Jadeja', runs: 24, balls: 16, fours: 2, sixes: 1, sr: 150.0, howOut: 'Not Out' }
      ],
      bowlingCard: [
        { playerId: 'CD100234', name: 'Vinod Gowda', overs: 3.4, maidens: 0, runs: 26, wickets: 2, economy: 7.1 },
        { playerId: 'CD100238', name: 'Hardik Pandya', overs: 4, maidens: 0, runs: 36, wickets: 1, economy: 9.0 }
      ],
      overs: [
        { overNumber: 15, bowlerName: 'Vinod Gowda', runsInOver: 8, maiden: false, balls: [
          { ballNumber: 1, runsScored: 1, extraType: null, isWicket: false, strikerName: 'Virat Kohli' },
          { ballNumber: 2, runsScored: 2, extraType: null, isWicket: false, strikerName: 'Ravindra Jadeja' },
          { ballNumber: 3, runsScored: 0, extraType: null, isWicket: false, strikerName: 'Ravindra Jadeja' },
          { ballNumber: 4, runsScored: 4, extraType: null, isWicket: false, strikerName: 'Ravindra Jadeja' }
        ]}
      ]
    }
  ]
};

export const SAMPLE_COMPLETED_MATCH = {
  id: 'match_comp_88',
  matchType: 'T20',
  totalOvers: 20,
  venue: 'Eden Gardens, Kolkata',
  date: '2026-08-22',
  status: 'completed',
  teamA: { id: 'tm_1', name: 'Bengaluru Strikers', code: 'BST', logo: '⚡' },
  teamB: { id: 'tm_3', name: 'Chennai Kings', code: 'CKI', logo: '🦁' },
  result: { winner: 'Bengaluru Strikers', margin: '24 runs', playerOfMatch: 'Vinod Gowda' },
  innings: [
    { battingTeam: 'Bengaluru Strikers', totalRuns: 195, totalWickets: 4, oversBowled: 20.0 },
    { battingTeam: 'Chennai Kings', totalRuns: 171, totalWickets: 8, oversBowled: 20.0 }
  ]
};
