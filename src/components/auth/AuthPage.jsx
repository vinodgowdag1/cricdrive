import React, { useState } from 'react';
import { User, Lock, Mail, Phone, ArrowRight, CheckCircle, Eye, EyeOff, AlertTriangle, KeyRound, HelpCircle, ShieldCheck, AtSign } from 'lucide-react';
import { CricDriveLogo } from '../common/CricDriveLogo';
import {
  saveUser,
  registerUserInStorage,
  normalizeUsername,
  isUsernameAvailableInStorage
} from '../../services/storage';
import { apiLogin, apiRegisterUser, apiCheckUsername, apiForgotPassword, apiResetPassword } from '../../services/api';

export const AuthPage = ({ onAuthSuccess }) => {
  const [authTab, setAuthTab] = useState('login'); // 'login' | 'register' | 'forgot'
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  // Login Form State (Single Identifier Field: Username, Email, or Mobile)
  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Registration Form State
  const [regName, setRegName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regUsernameStatus, setRegUsernameStatus] = useState(null);
  const [regEmail, setRegEmail] = useState('');
  const [regMobile, setRegMobile] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);

  // Forgot Password Form State
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [isResetStep, setIsResetStep] = useState(false);

  // Handle Username Input & Real-time Availability Check
  const handleRegUsernameChange = async (val) => {
    setRegUsername(val);
    const clean = normalizeUsername(val);
    if (!clean) {
      setRegUsernameStatus(null);
      return;
    }
    if (clean.length < 3 || clean.length > 20) {
      setRegUsernameStatus({
        available: false,
        message: 'Username must be 3-20 characters long.'
      });
      return;
    }

    const isAvailLocal = isUsernameAvailableInStorage(clean);
    if (!isAvailLocal) {
      setRegUsernameStatus({
        available: false,
        message: `Username "@${clean}" is already taken. Try another.`
      });
      return;
    }

    const res = await apiCheckUsername(clean);
    if (res && res.available !== undefined) {
      setRegUsernameStatus({
        available: res.available,
        message: res.message || (res.available ? `Username "@${clean}" is available!` : `Username "@${clean}" is taken.`)
      });
    } else {
      setRegUsernameStatus({
        available: true,
        message: `Username "@${clean}" is available!`
      });
    }
  };

  // 1. HANDLER: Login Submission
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!identifier.trim()) {
      setError('Please enter your username, email address, or mobile number.');
      return;
    }

    if (!loginPassword) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    const res = await apiLogin(identifier.trim(), loginPassword);
    setLoading(false);

    if (res && res.success && res.user) {
      registerUserInStorage(res.user);
      saveUser(res.user);
      onAuthSuccess(res.user);
    } else {
      setError(res?.message || 'Incorrect username, email/mobile number, or password.');
    }
  };

  // 2. HANDLER: Registration Submission (Validates Unique Username & Unique Player ID)
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!regName.trim()) {
      setError('Please enter your full name.');
      return;
    }

    if (regUsernameStatus && !regUsernameStatus.available) {
      setError(regUsernameStatus.message || 'Please choose an available username.');
      return;
    }

    if (!regEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    const cleanMob = regMobile.replace(/\D/g, '');
    if (cleanMob.length < 10) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    if (!regPassword) {
      setError('Please enter a password.');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setError('Passwords do not match. Please check again.');
      return;
    }

    setLoading(true);
    const res = await apiRegisterUser({
      name: regName.trim(),
      username: regUsername.trim(),
      email: regEmail.trim(),
      mobile: cleanMob,
      password: regPassword,
      confirmPassword: regConfirmPassword
    });
    setLoading(false);

    if (res && res.success && res.user) {
      registerUserInStorage(res.user);
      saveUser(res.user);
      onAuthSuccess(res.user);
    } else {
      setError(res?.message || 'Failed to create account. Please try again.');
    }
  };

  // 3. HANDLER: Request Password Reset Token
  const handleForgotPasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!forgotIdentifier.trim()) {
      setError('Please enter your registered username, email, or mobile number.');
      return;
    }

    setLoading(true);
    const res = await apiForgotPassword(forgotIdentifier.trim());
    setLoading(false);

    if (res && res.success) {
      setSuccessMsg('Reset token generated! Enter your reset token below to update password.');
      if (res.resetToken) setResetToken(res.resetToken);
      setIsResetStep(true);
    } else {
      setError(res?.message || 'No account found with this username, email, or mobile number.');
    }
  };

  // 4. HANDLER: Reset Password with Token
  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!resetToken.trim()) {
      setError('Please enter your password reset token.');
      return;
    }

    if (!newPassword) {
      setError('Please enter a new password.');
      return;
    }

    setLoading(true);
    const res = await apiResetPassword(resetToken.trim(), newPassword);
    setLoading(false);

    if (res && res.success) {
      setSuccessMsg('Password updated successfully! Redirecting to Login...');
      setTimeout(() => {
        setAuthTab('login');
        setIsResetStep(false);
        setForgotIdentifier('');
        setResetToken('');
        setNewPassword('');
        setSuccessMsg('');
      }, 1500);
    } else {
      setError(res?.message || 'Invalid or expired password reset token.');
    }
  };

  return (
    <div className="min-h-screen bg-emerald-950 flex flex-col justify-center items-center p-4 relative overflow-hidden font-sans">
      {/* Background Glow Blobs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-yellow-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Main Container Card */}
      <div className="w-full max-w-md glass-panel p-6 sm:p-8 rounded-3xl border border-yellow-500/30 shadow-2xl relative z-10 space-y-6">
        
        {/* Brand Header */}
        <div className="text-center space-y-2 flex flex-col items-center">
          <CricDriveLogo size="lg" className="justify-center" />
          <p className="text-xs text-emerald-300 font-medium pt-1">
            {authTab === 'login' && 'Sign in to access your scoring dashboard & profile'}
            {authTab === 'register' && 'Create your CricDrive player account'}
            {authTab === 'forgot' && 'Reset your password securely'}
          </p>
        </div>

        {/* Error / Success Messages */}
        {error && (
          <div className="p-3.5 rounded-2xl bg-red-950/90 border border-red-500/50 text-red-200 text-xs font-semibold flex items-center space-x-2 animate-shake">
            <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3.5 rounded-2xl bg-emerald-900/80 border border-emerald-500/50 text-emerald-200 text-xs font-semibold flex items-center space-x-2">
            <CheckCircle className="w-4 h-4 text-yellow-400 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Top Auth Tab Switcher (LOGIN vs REGISTER) */}
        {authTab !== 'forgot' && (
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-emerald-950/80 border border-emerald-800 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setAuthTab('login');
                setError('');
                setSuccessMsg('');
              }}
              className={`py-2.5 rounded-xl transition-all cursor-pointer ${
                authTab === 'login'
                  ? 'bg-yellow-400 text-emerald-950 shadow-md font-extrabold'
                  : 'text-emerald-300 hover:text-white'
              }`}
            >
              LOGIN
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('register');
                setError('');
                setSuccessMsg('');
              }}
              className={`py-2.5 rounded-xl transition-all cursor-pointer ${
                authTab === 'register'
                  ? 'bg-yellow-400 text-emerald-950 shadow-md font-extrabold'
                  : 'text-emerald-300 hover:text-white'
              }`}
            >
              REGISTER
            </button>
          </div>
        )}

        {/* 1. LOGIN FORM */}
        {authTab === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-emerald-200 mb-1">
                Username, Email, or Mobile Number
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-yellow-400">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter username, email, or mobile number"
                  className="w-full pl-10 pr-4 py-3 rounded-2xl bg-emerald-950 border border-emerald-700 text-white font-bold text-sm focus:outline-none focus:border-yellow-400"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-semibold text-emerald-200">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('forgot');
                    setError('');
                    setSuccessMsg('');
                  }}
                  className="text-xs text-yellow-400 font-bold hover:underline cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-yellow-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showLoginPassword ? 'text' : 'password'}
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full pl-10 pr-10 py-3 rounded-2xl bg-emerald-950 border border-emerald-700 text-white font-bold text-sm focus:outline-none focus:border-yellow-400"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword(!showLoginPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-emerald-400 hover:text-white cursor-pointer"
                >
                  {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-600 text-emerald-950 font-extrabold text-sm hover:brightness-110 transition-all shadow-xl flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50 mt-2"
            >
              <span>{loading ? 'Authenticating...' : 'Sign In to CricDrive'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="text-center pt-2 text-xs text-emerald-300">
              Don't have an account yet?{' '}
              <button
                type="button"
                onClick={() => {
                  setAuthTab('register');
                  setError('');
                  setSuccessMsg('');
                }}
                className="text-yellow-400 font-bold hover:underline cursor-pointer"
              >
                Register Now
              </button>
            </div>
          </form>
        )}

        {/* 2. REGISTRATION FORM */}
        {authTab === 'register' && (
          <form onSubmit={handleRegisterSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-emerald-200 mb-1">
                Full Name *
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-yellow-400">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-emerald-950 border border-emerald-700 text-white font-bold text-xs focus:outline-none focus:border-yellow-400"
                />
              </div>
            </div>

            {/* Username Field with Real-Time Availability Checking */}
            <div>
              <label className="block text-xs font-semibold text-emerald-200 mb-1 flex items-center justify-between">
                <span>Unique Username *</span>
                <span className="text-[10px] text-emerald-400">Unique identifier</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-yellow-400">
                  <AtSign className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  value={regUsername}
                  onChange={(e) => handleRegUsernameChange(e.target.value)}
                  placeholder="Enter username"
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-emerald-950 border border-emerald-700 text-white font-bold text-xs focus:outline-none focus:border-yellow-400"
                />
              </div>
              {regUsernameStatus && (
                <p
                  className={`text-[11px] mt-1 font-semibold ${
                    regUsernameStatus.available ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {regUsernameStatus.available ? '🟢 ' : '🔴 '}
                  {regUsernameStatus.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-emerald-200 mb-1">
                Email Address *
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-yellow-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-emerald-950 border border-emerald-700 text-white font-bold text-xs focus:outline-none focus:border-yellow-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-emerald-200 mb-1">
                Mobile Number (India) *
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-yellow-400">
                  <Phone className="w-4 h-4" />
                </div>
                <input
                  type="tel"
                  required
                  value={regMobile}
                  onChange={(e) => setRegMobile(e.target.value)}
                  placeholder="Enter your mobile number"
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-emerald-950 border border-emerald-700 text-white font-bold text-xs focus:outline-none focus:border-yellow-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-emerald-200 mb-1">
                Password *
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-yellow-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showRegPassword ? 'text' : 'password'}
                  required
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full pl-10 pr-10 py-2.5 rounded-2xl bg-emerald-950 border border-emerald-700 text-white font-bold text-xs focus:outline-none focus:border-yellow-400"
                />
                <button
                  type="button"
                  onClick={() => setShowRegPassword(!showRegPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-emerald-400 hover:text-white cursor-pointer"
                >
                  {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-emerald-200 mb-1">
                Confirm Password *
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-yellow-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showRegConfirmPassword ? 'text' : 'password'}
                  required
                  value={regConfirmPassword}
                  onChange={(e) => setRegConfirmPassword(e.target.value)}
                  placeholder="Confirm password"
                  className="w-full pl-10 pr-10 py-2.5 rounded-2xl bg-emerald-950 border border-emerald-700 text-white font-bold text-xs focus:outline-none focus:border-yellow-400"
                />
                <button
                  type="button"
                  onClick={() => setShowRegConfirmPassword(!showRegConfirmPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-emerald-400 hover:text-white cursor-pointer"
                >
                  {showRegConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || (regUsernameStatus && !regUsernameStatus.available)}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-600 text-emerald-950 font-extrabold text-xs hover:brightness-110 transition-all shadow-xl flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50 mt-2"
            >
              <span>{loading ? 'Creating Account...' : 'Complete Registration'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="text-center pt-2 text-xs text-emerald-300">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setAuthTab('login');
                  setError('');
                  setSuccessMsg('');
                }}
                className="text-yellow-400 font-bold hover:underline cursor-pointer"
              >
                Login
              </button>
            </div>
          </form>
        )}

        {/* 3. FORGOT PASSWORD FORM */}
        {authTab === 'forgot' && (
          <div className="space-y-4">
            {!isResetStep ? (
              <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-emerald-200 mb-1">
                    Username, Registered Email, or Mobile
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-yellow-400">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      required
                      value={forgotIdentifier}
                      onChange={(e) => setForgotIdentifier(e.target.value)}
                      placeholder="Enter username, email, or mobile"
                      className="w-full pl-10 pr-4 py-3 rounded-2xl bg-emerald-950 border border-emerald-700 text-white font-bold text-xs focus:outline-none focus:border-yellow-400"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-600 text-emerald-950 font-extrabold text-xs hover:brightness-110 transition-all shadow-xl flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>{loading ? 'Verifying...' : 'Request Password Reset Token'}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-emerald-200 mb-1">
                    Reset Token
                  </label>
                  <input
                    type="text"
                    required
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    placeholder="Enter reset token"
                    className="w-full px-4 py-3 rounded-2xl bg-emerald-950 border border-emerald-700 text-white font-bold text-xs focus:outline-none focus:border-yellow-400 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-emerald-200 mb-1">
                    New Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-yellow-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter new password"
                      className="w-full pl-10 pr-10 py-3 rounded-2xl bg-emerald-950 border border-emerald-700 text-white font-bold text-xs focus:outline-none focus:border-yellow-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-emerald-400 hover:text-white cursor-pointer"
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-600 text-emerald-950 font-extrabold text-xs hover:brightness-110 transition-all shadow-xl flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>{loading ? 'Updating Password...' : 'Save New Password'}</span>
                </button>
              </form>
            )}

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('login');
                  setIsResetStep(false);
                  setError('');
                  setSuccessMsg('');
                }}
                className="text-xs text-yellow-400 font-bold hover:underline cursor-pointer"
              >
                ← Back to Login
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
