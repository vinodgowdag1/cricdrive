import React, { useState, useRef } from 'react';
import Webcam from 'react-webcam';
import { Camera, Upload, Check, X, RefreshCw, Trash2, User } from 'lucide-react';
import { saveUser } from '../../services/storage';

export const ProfilePictureModal = ({ isOpen, onClose, user, onProfileUpdated }) => {
  const [mode, setMode] = useState('choose'); // 'choose' | 'camera' | 'upload' | 'preview'
  const [capturedImage, setCapturedImage] = useState(null);
  const [cameraError, setCameraError] = useState('');
  const webcamRef = useRef(null);
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const capturePhoto = () => {
    if (webcamRef.current) {
      const imageSrc = webcamRef.current.getScreenshot();
      if (imageSrc) {
        setCapturedImage(imageSrc);
        setMode('preview');
      } else {
        setCameraError('Unable to capture photo. Please try file upload.');
      }
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert('Image size exceeds 5MB limit');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setCapturedImage(reader.result);
        setMode('preview');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleConfirmPhoto = () => {
    if (capturedImage && user) {
      const updatedUser = {
        ...user,
        profilePicUrl: capturedImage
      };
      saveUser(updatedUser);
      onProfileUpdated(updatedUser);
      onClose();
    }
  };

  // Remove Profile Photo Handler
  const handleRemovePhoto = () => {
    if (!user) return;
    const updatedUser = {
      ...user,
      profilePicUrl: null
    };
    saveUser(updatedUser);
    onProfileUpdated(updatedUser);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-md p-6 glass-panel rounded-2xl border border-yellow-500/30 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-emerald-400 hover:text-white p-1 rounded-full hover:bg-emerald-800/40"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-xl font-bold text-white font-heading mb-4 flex items-center space-x-2">
          <Camera className="w-5 h-5 text-yellow-400" />
          <span>Manage Profile Picture</span>
        </h3>

        {/* Mode: Choose */}
        {mode === 'choose' && (
          <div className="space-y-4 my-6">
            <div className="w-32 h-32 mx-auto rounded-full border-4 border-yellow-400 overflow-hidden shadow-xl bg-emerald-950 flex items-center justify-center relative group">
              {user?.profilePicUrl ? (
                <img
                  src={user.profilePicUrl}
                  alt="Current Avatar"
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-16 h-16 text-emerald-400" />
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => setMode('camera')}
                className="p-4 rounded-xl glass-card hover:glass-card-gold transition-all border border-emerald-600/40 text-center space-y-2 cursor-pointer"
              >
                <Camera className="w-7 h-7 mx-auto text-yellow-400" />
                <div className="font-semibold text-sm text-white">Take Photo</div>
                <div className="text-xs text-emerald-300">Use Live Camera</div>
              </button>

              <button
                onClick={() => fileInputRef.current?.click()}
                className="p-4 rounded-xl glass-card hover:glass-card-gold transition-all border border-emerald-600/40 text-center space-y-2 cursor-pointer"
              >
                <Upload className="w-7 h-7 mx-auto text-yellow-400" />
                <div className="font-semibold text-sm text-white">Upload File</div>
                <div className="text-xs text-emerald-300">From Device Gallery</div>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>

            {/* REMOVE PROFILE PHOTO BUTTON */}
            {user?.profilePicUrl && (
              <button
                onClick={handleRemovePhoto}
                className="w-full py-2.5 rounded-xl bg-red-950/80 text-red-300 border border-red-500/40 hover:bg-red-900 font-bold text-xs flex items-center justify-center space-x-1.5 cursor-pointer transition-colors"
              >
                <Trash2 className="w-4 h-4 text-red-400" />
                <span>Remove Profile Photo</span>
              </button>
            )}
          </div>
        )}

        {/* Mode: Camera Live Stream */}
        {mode === 'camera' && (
          <div className="space-y-4 my-4 text-center">
            {cameraError ? (
              <p className="text-red-400 text-sm">{cameraError}</p>
            ) : (
              <div className="relative w-64 h-64 mx-auto rounded-full overflow-hidden border-4 border-yellow-400 shadow-2xl bg-black">
                <Webcam
                  audio={false}
                  ref={webcamRef}
                  screenshotFormat="image/jpeg"
                  videoConstraints={{ facingMode: 'user', width: 400, height: 400 }}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="flex justify-center space-x-3 pt-2">
              <button
                onClick={() => setMode('choose')}
                className="px-4 py-2 rounded-lg bg-emerald-900/60 text-emerald-200 text-sm font-semibold"
              >
                Back
              </button>
              <button
                onClick={capturePhoto}
                className="px-6 py-2.5 rounded-lg bg-gradient-to-r from-yellow-400 to-amber-500 text-emerald-950 font-bold text-sm shadow-lg flex items-center space-x-2 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>Capture Snapshot</span>
              </button>
            </div>
          </div>
        )}

        {/* Mode: Preview & Crop Confirmation */}
        {mode === 'preview' && (
          <div className="space-y-4 my-4 text-center">
            <div className="w-40 h-40 mx-auto rounded-full overflow-hidden border-4 border-yellow-400 shadow-2xl">
              <img src={capturedImage} alt="Captured Preview" className="w-full h-full object-cover" />
            </div>

            <p className="text-xs text-emerald-300">Previewing your new player profile avatar</p>

            <div className="flex justify-center space-x-3 pt-2">
              <button
                onClick={() => { setCapturedImage(null); setMode('choose'); }}
                className="px-4 py-2 rounded-lg bg-emerald-900/60 text-emerald-200 text-sm font-semibold flex items-center space-x-1"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Retake</span>
              </button>
              <button
                onClick={handleConfirmPhoto}
                className="px-6 py-2.5 rounded-lg bg-gradient-to-r from-yellow-400 to-amber-500 text-emerald-950 font-bold text-sm shadow-lg flex items-center space-x-2 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Save Profile Picture</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
