import React, { useState, useEffect } from 'react';
import { Phone, ShieldCheck, User, Calendar, Award, Lock, ArrowRight, CheckCircle } from 'lucide-react';
import { CricDriveLogo } from '../common/CricDriveLogo';
import { generatePlayerId, saveUser } from '../../services/storage';

export const AuthModal = ({ isOpen, onClose, onAuthSuccess }) => {
  const [step, setStep] = useState('mobile'); // 'mobile' | 'otp' | 'register' | 'password'
  const [mobile, setMobile] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [timer, setTimer] = useState(60);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [generatedPlayerId, setGeneratedPlayerId] = useState('');

  // Registration Form state
  const [regData, setRegData] = useState({
    name: '',
    dob: '',
    role: 'All-rounder',
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm fast-medium'
  });

  useEffect(() => {
    let interval;
    if (step === 'otp' && timer > 0) {
      interval = setInterval(() => setTimer((t) => t - 1), 1000);
    }
    return () => clearInterval(interval);
  }, [step, timer]);

  if (!isOpen) return null;

  const handleSendOtp = (e) => {
    e.preventDefault();
    if (mobile.length < 10) {
      setError('Please enter a valid 10-digit mobile number');
      return;
    }
    setError('');
    setStep('otp');
    setTimer(60);
  };

  const handleOtpChange = (index, value) => {
    if (isNaN(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto-focus next field
    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-input-${index + 1}`);
      if (nextInput) nextInput.focus();
    }
  };

  const handleVerifyOtp = (e) => {
    e.preventDefault();
    const otpCode = otp.join('');
    if (otpCode.length !== 6) {
      setError('Please enter complete 6-digit OTP');
      return;
    }
    setError('');

    // Check if new user or existing user simulation
    if (mobile === '9876543210') {
      // Existing user login
      onAuthSuccess();
    } else {
      // New user registration step
      const pId = generatePlayerId();
      setGeneratedPlayerId(pId);
      setStep('register');
    }
  };

  const handleCompleteRegister = (e) => {
    e.preventDefault();
    if (!regData.name.trim()) {
      setError('Please enter your full name');
      return;
    }

    const newUser = {
      id: `usr_${Date.now()}`,
      playerId: generatedPlayerId,
      mobile: `${countryCode}${mobile}`,
      name: regData.name,
      dob: regData.dob,
      role: regData.role,
      battingStyle: regData.battingStyle,
      bowlingStyle: regData.bowlingStyle,
      profilePicUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
      careerStats: {
        matches: 0,
        runs: 0,
        wickets: 0,
        avg: 0,
        sr: 0,
        economy: 0,
        centuries: 0,
        fifties: 0,
        fiveWicketHauls: 0
      }
    };

    saveUser(newUser);
    onAuthSuccess(newUser);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-md p-6 glass-panel rounded-2xl border border-yellow-500/30 shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-emerald-800/50">
          <CricDriveLogo size="md" />
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-red-900/60 border border-red-500/50 text-red-200 text-xs flex items-center space-x-2">
            <span>⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {/* Step 1: Mobile Number Entry */}
        {step === 'mobile' && (
          <form onSubmit={handleSendOtp} className="mt-6 space-y-4">
            <label className="block text-sm font-semibold text-emerald-200">Mobile Number</label>
            <div className="flex space-x-2">
              <select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="px-3 py-3 rounded-xl bg-emerald-950/80 border border-emerald-700/60 text-white font-semibold focus:outline-none focus:border-yellow-400"
              >
                <option value="+91">🇮🇳 +91</option>
                <option value="+1">🇺🇸 +1</option>
                <option value="+44">🇬🇧 +44</option>
                <option value="+61">🇦🇺 +61</option>
                <option value="+94">🇱🇰 +94</option>
              </select>
              <div className="relative flex-1">
                <Phone className="absolute left-3 top-3.5 w-5 h-5 text-emerald-400" />
                <input
                  type="tel"
                  maxLength={10}
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 10-digit number"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-emerald-950/80 border border-emerald-700/60 text-white placeholder-emerald-600 focus:outline-none focus:border-yellow-400 font-medium"
                />
              </div>
            </div>

            <div className="flex justify-between items-center text-xs text-emerald-400 pt-1">
              <span>OTP will be sent via SMS</span>
              <button
                type="button"
                onClick={() => setStep('password')}
                className="text-yellow-400 hover:underline cursor-pointer"
              >
                Login with Password?
              </button>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-600 text-emerald-950 font-bold text-base hover:brightness-110 transition-all shadow-lg cursor-pointer flex items-center justify-center space-x-2"
            >
              <span>Get Verification OTP</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </form>
        )}

        {/* Step 2: OTP Verification */}
        {step === 'otp' && (
          <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
            <div className="text-center space-y-1">
              <p className="text-sm text-emerald-200">Enter 6-digit OTP sent to</p>
              <p className="text-base font-bold text-yellow-400">{countryCode} {mobile}</p>
            </div>

            <div className="flex justify-center space-x-2 my-4">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  id={`otp-input-${index}`}
                  type="text"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(index, e.target.value)}
                  className="w-11 h-12 text-center text-xl font-bold rounded-lg bg-emerald-950/90 border border-yellow-500/40 text-yellow-400 focus:border-yellow-300 focus:ring-2 focus:ring-yellow-400/20 focus:outline-none"
                />
              ))}
            </div>

            <div className="flex justify-between items-center text-xs text-emerald-300">
              <button
                type="button"
                onClick={() => setStep('mobile')}
                className="text-emerald-400 hover:underline cursor-pointer"
              >
                Change Mobile
              </button>
              {timer > 0 ? (
                <span>Resend in {timer}s</span>
              ) : (
                <button
                  type="button"
                  onClick={() => setTimer(60)}
                  className="text-yellow-400 font-bold hover:underline cursor-pointer"
                >
                  Resend OTP Now
                </button>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-600 text-emerald-950 font-bold text-base hover:brightness-110 transition-all shadow-lg cursor-pointer flex items-center justify-center space-x-2"
            >
              <ShieldCheck className="w-5 h-5" />
              <span>Verify & Continue</span>
            </button>

            <p className="text-xs text-center text-emerald-400 mt-2">
              Tip: Use <span className="text-yellow-400 font-bold">123456</span> for demo testing.
            </p>
          </form>
        )}

        {/* Step 3: Registration Profile Setup */}
        {step === 'register' && (
          <form onSubmit={handleCompleteRegister} className="mt-4 space-y-3">
            <div className="p-3 rounded-xl bg-emerald-900/40 border border-yellow-500/30 text-center">
              <span className="text-xs text-emerald-300">Your Unique CricDrive Player ID</span>
              <div className="text-2xl font-extrabold text-yellow-400 tracking-wider font-heading">{generatedPlayerId}</div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-emerald-200 mb-1">Full Name</label>
              <div className="relative">
                <User className="absolute left-3 top-3 w-4 h-4 text-emerald-400" />
                <input
                  type="text"
                  required
                  placeholder="Enter full name"
                  value={regData.name}
                  onChange={(e) => setRegData({ ...regData, name: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-emerald-950/80 border border-emerald-700/60 text-white text-sm placeholder-emerald-600 focus:outline-none focus:border-yellow-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-emerald-200 mb-1">Date of Birth</label>
                <input
                  type="date"
                  value={regData.dob}
                  onChange={(e) => setRegData({ ...regData, dob: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-emerald-950/80 border border-emerald-700/60 text-white text-sm focus:outline-none focus:border-yellow-400"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-emerald-200 mb-1">Player Role</label>
                <select
                  value={regData.role}
                  onChange={(e) => setRegData({ ...regData, role: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-emerald-950/80 border border-emerald-700/60 text-white text-sm focus:outline-none focus:border-yellow-400"
                >
                  <option value="Batter">Batter</option>
                  <option value="Bowler">Bowler</option>
                  <option value="All-rounder">All-rounder</option>
                  <option value="Wicketkeeper">Wicketkeeper</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-emerald-200 mb-1">Batting Style</label>
                <select
                  value={regData.battingStyle}
                  onChange={(e) => setRegData({ ...regData, battingStyle: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-emerald-950/80 border border-emerald-700/60 text-white text-sm focus:outline-none focus:border-yellow-400"
                >
                  <option value="Right-hand bat">Right-hand bat</option>
                  <option value="Left-hand bat">Left-hand bat</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-emerald-200 mb-1">Bowling Style</label>
                <select
                  value={regData.bowlingStyle}
                  onChange={(e) => setRegData({ ...regData, bowlingStyle: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-emerald-950/80 border border-emerald-700/60 text-white text-sm focus:outline-none focus:border-yellow-400"
                >
                  <option value="Right-arm fast">Right-arm fast</option>
                  <option value="Right-arm fast-medium">Right-arm fast-medium</option>
                  <option value="Right-arm offbreak">Right-arm offbreak</option>
                  <option value="Slow left-arm">Slow left-arm</option>
                  <option value="None">None</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 mt-2 rounded-xl bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-600 text-emerald-950 font-bold text-sm hover:brightness-110 transition-all shadow-lg cursor-pointer flex items-center justify-center space-x-2"
            >
              <CheckCircle className="w-5 h-5" />
              <span>Complete Profile Registration</span>
            </button>
          </form>
        )}

        {/* Step 4: Password Login */}
        {step === 'password' && (
          <form onSubmit={(e) => { e.preventDefault(); onAuthSuccess(); }} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-emerald-200 mb-1">Mobile Number</label>
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="Registered mobile"
                className="w-full px-4 py-2.5 rounded-lg bg-emerald-950/80 border border-emerald-700/60 text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-emerald-200 mb-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 w-4 h-4 text-emerald-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-emerald-950/80 border border-emerald-700/60 text-white text-sm"
                />
              </div>
            </div>
            <div className="flex justify-between items-center text-xs">
              <button
                type="button"
                onClick={() => setStep('mobile')}
                className="text-yellow-400 hover:underline cursor-pointer"
              >
                Back to OTP Login
              </button>
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-yellow-400 to-amber-500 text-emerald-950 font-bold text-sm"
            >
              Login
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
