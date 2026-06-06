/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  signInAnonymously,
  onAuthStateChanged,
  User as FirebaseUser
} from "firebase/auth";
import { auth, isFirebaseEnabled } from "../firebase";
import { LogIn, LogOut, User, Database, ShieldAlert, Sparkles, UserCheck } from "lucide-react";

interface AuthBarProps {
  onUserChange: (user: FirebaseUser | { uid: string; displayName: string; isAnonymous: boolean } | null) => void;
}

export default function AuthBar({ onUserChange }: AuthBarProps) {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(isFirebaseEnabled);
  const [localGuest, setLocalGuest] = useState<{ uid: string; displayName: string; isAnonymous: boolean } | null>(null);

  useEffect(() => {
    // Check if we have a saved simulated local guest in localStorage
    const savedGuest = localStorage.getItem("quote_simulated_user");
    if (savedGuest) {
      const parsed = JSON.parse(savedGuest);
      setLocalGuest(parsed);
      if (!isFirebaseEnabled) {
        setCurrentUser(parsed);
        onUserChange(parsed);
      }
    }
  }, []);

  useEffect(() => {
    if (!isFirebaseEnabled) {
      setLoading(false);
      return;
    }

    if (auth) {
      const unsubscribe = onAuthStateChanged(auth, (user) => {
        setCurrentUser(user);
        onUserChange(user);
        setLoading(false);
      });
      return () => unsubscribe();
    }
  }, []);

  const handleGoogleSignIn = async () => {
    if (!isFirebaseEnabled || !auth) return;
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err) {
      console.error("Google login failed, testing anonymous fallback...", err);
      try {
        await signInAnonymously(auth);
      } catch (anonErr) {
        console.error("Anonymous authentication also failed.", anonErr);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGuestSignIn = async () => {
    if (isFirebaseEnabled && auth) {
      setLoading(true);
      try {
        await signInAnonymously(auth);
      } catch (err) {
        console.error("Anonymous sign in failed:", err);
      } finally {
        setLoading(false);
      }
    } else {
      // Local simulated guest account for local storage mode
      const guestObj = {
        uid: "local_guest_" + Math.random().toString(36).substring(2, 11),
        displayName: "Guest Voyager",
        isAnonymous: true
      };
      localStorage.setItem("quote_simulated_user", JSON.stringify(guestObj));
      setLocalGuest(guestObj);
      setCurrentUser(guestObj);
      onUserChange(guestObj);
    }
  };

  const handleSignOut = async () => {
    if (isFirebaseEnabled && auth) {
      setLoading(true);
      try {
        await signOut(auth);
      } catch (err) {
        console.error("Sign out fail:", err);
      } finally {
        setLoading(false);
      }
    } else {
      localStorage.removeItem("quote_simulated_user");
      setLocalGuest(null);
      setCurrentUser(null);
      onUserChange(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center space-x-2 text-xs text-slate-400 animate-pulse bg-slate-50/50 dark:bg-slate-900/50 px-3 py-1.5 rounded-full border border-slate-100 dark:border-slate-800">
        <Sparkles className="w-3 height-3 animate-spin text-amber-500" />
        <span>Authenticating Secure Stream...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3" id="authentication-hub">
      {currentUser ? (
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-emerald-50 dark:bg-emerald-950/30 px-3.5 py-1.5 rounded-full border border-emerald-100 dark:border-emerald-900/40 shadow-sm">
            {currentUser.isAnonymous ? (
              <User className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
            )}
            <span className="text-xs font-medium text-emerald-800 dark:text-emerald-300">
              {currentUser.displayName || (currentUser.isAnonymous ? "Guest Companion" : currentUser.email?.split("@")[0] || "Voyager")}
            </span>
          </div>

          <button
            onClick={handleSignOut}
            className="flex items-center gap-1 bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-600 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-rose-950/30 dark:hover:text-rose-400 transition-all duration-200 px-3 py-1.5 rounded-full text-xs font-medium border border-slate-200 dark:border-slate-700/60 cursor-pointer"
            id="sign-out-btn"
          >
            <LogOut className="w-3 h-3" />
            <span>Sign Out</span>
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          {isFirebaseEnabled ? (
            <>
              <button
                onClick={handleGoogleSignIn}
                className="flex items-center gap-1.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-medium shadow-sm hover:shadow transition-all duration-200 px-4 py-1.5 rounded-full text-xs cursor-pointer"
                id="google-sign-in-btn"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Connect Google Account</span>
              </button>

              <button
                onClick={handleGuestSignIn}
                className="flex items-center gap-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 dark:bg-slate-800/90 dark:text-slate-200 dark:hover:bg-slate-800 px-3.5 py-1.5 rounded-full text-xs border border-slate-200 dark:border-slate-700 cursor-pointer transition-all"
                id="guest-sign-in-btn"
              >
                <span>Guest Companion</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 flex items-center gap-1" title="ToS unconfirmed or missing credentials">
                <Database className="w-3 h-3 text-indigo-400" />
                Local Isolation Active
              </span>
              <button
                onClick={handleGuestSignIn}
                className="flex items-center gap-1 text-xs px-3 py-1 rounded-full bg-indigo-550 text-white hover:bg-indigo-600 cursor-pointer transition-all shadow-sm"
                id="simulate-account-btn"
              >
                <LogIn className="w-3 h-3" />
                Create local profile
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
