/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { User } from '../types';
import { KeyRound, ShieldAlert, LogOut, RefreshCw, Key } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface UserSwitchProps {
  users: User[];
  currentUser: User;
  onUserChange: (user: User) => void;
}

export default function UserSwitch({ users, currentUser, onUserChange }: UserSwitchProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleUserClick = (user: User) => {
    if (user.id === currentUser.id) {
      setIsOpen(false);
      return;
    }
    setSelectedUser(user);
    setPin('');
    setError('');
  };

  const handleKeyPress = (num: string) => {
    if (pin.length < 6) {
      setPin(prev => prev + num);
      setError('');
    }
  };

  const handleClear = () => {
    setPin('');
  };

  const handleBackspace = () => {
    setPin(prev => prev.slice(0, -1));
  };

  const handleSubmitPIN = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedUser) return;

    if (pin === selectedUser.pin_akses) {
      onUserChange(selectedUser);
      setSelectedUser(null);
      setPin('');
      setIsOpen(false);
    } else {
      setError('PIN Akses Salah! Silakan coba lagi.');
      setPin('');
    }
  };

  return (
    <div className="relative">
      {/* Current Active User Button */}
      <button
        id="btn-active-user"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-3 px-3 py-2 bg-white hover:bg-slate-50 rounded-lg border border-slate-200 transition shadow-xs cursor-pointer"
      >
        <span className="w-8 h-8 rounded bg-blue-100 flex items-center justify-center text-lg shadow-inner">
          {currentUser.foto_profil || '👤'}
        </span>
        <div className="text-left hidden sm:block">
          <p className="text-xs font-semibold text-slate-800">{currentUser.nama_user}</p>
          <span className="inline-block text-[10px] font-bold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded-sm uppercase">
            {currentUser.role.replace('_', ' ')}
          </span>
        </div>
        <RefreshCw className="w-3.5 h-3.5 text-slate-400" />
      </button>

      {/* Account Switcher Dropdown */}
      <AnimatePresence>
        {isOpen && (
          <>
            <div 
              className="fixed inset-0 z-40" 
              onClick={() => {
                if (!selectedUser) setIsOpen(false);
              }} 
            />
            
            <motion.div
              id="dropdown-user-switch"
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-xl shadow-md z-50 p-4"
            >
              {!selectedUser ? (
                <div>
                  <h3 className="text-sm font-bold text-slate-800 mb-3 px-1 flex items-center gap-1.5">
                    <Key className="w-4 h-4 text-blue-500" />
                    Pindah Akun Staf Cepat
                  </h3>
                  
                  <div className="space-y-1">
                    {users.map(u => {
                      const isActive = u.id === currentUser.id;
                      return (
                        <button
                          key={u.id}
                          id={`user-opt-${u.id}`}
                          onClick={() => handleUserClick(u)}
                          className={`w-full flex items-center justify-between p-2.5 rounded-lg text-left transition cursor-pointer ${
                            isActive 
                              ? 'bg-blue-50/70 border border-blue-200/50' 
                              : 'hover:bg-slate-50 border border-transparent'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span className="w-9 h-9 rounded bg-slate-100 flex items-center justify-center text-lg border border-slate-200">
                              {u.foto_profil || '👤'}
                            </span>
                            <div>
                              <p className="text-xs font-bold text-slate-800">{u.nama_user}</p>
                              <p className="text-[10px] text-slate-500 font-medium">Role: {u.role.replace('_', ' ')}</p>
                            </div>
                          </div>
                          
                          {isActive ? (
                            <span className="text-[9px] bg-blue-600 text-white font-bold px-2 py-0.5 rounded">
                              AKTIF
                            </span>
                          ) : (
                            <span className="text-[9px] text-slate-400 font-semibold px-2 py-0.5 bg-slate-100 rounded group-hover:bg-blue-100 hover:text-blue-600">
                              PILIH
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  
                  <div className="mt-3 pt-3 border-t border-slate-200 text-center">
                    <p className="text-[10px] text-slate-400 font-mono">
                      Info: Tiap Akun butuh 6 digit PIN masing-masing.
                    </p>
                  </div>
                </div>
              ) : (
                /* PIN Akses Pad Screen */
                <div>
                  <div className="text-center mb-4">
                    <span className="w-12 h-12 rounded bg-blue-50 flex items-center justify-center text-2xl mx-auto border border-blue-100 shadow-xs mb-2">
                      {selectedUser.foto_profil}
                    </span>
                    <h4 className="text-xs font-bold text-slate-800">
                      Otorisasi {selectedUser.nama_user}
                    </h4>
                    <p className="text-[10px] text-slate-500">
                      Role Keamanan: {selectedUser.role.replace('_', ' ')}
                    </p>
                  </div>

                  <form onSubmit={handleSubmitPIN} className="space-y-4">
                    {/* Dots indicator */}
                    <div className="flex justify-center gap-3 py-1">
                      {[...Array(6)].map((_, i) => (
                        <div
                          key={i}
                          className={`w-3.5 h-3.5 rounded-full border transition ${
                            i < pin.length
                              ? 'bg-blue-600 border-blue-600 scale-110 shadow-xs shadow-blue-200'
                              : 'bg-slate-100 border-slate-300'
                          }`}
                        />
                      ))}
                    </div>

                    {error && (
                      <div className="flex items-center gap-1.5 p-2 bg-red-50 text-red-700 rounded-lg text-[10px] font-semibold border border-red-200/50 text-center justify-center">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        {error}
                      </div>
                    )}

                    {/* Numeric Keyboard */}
                    <div className="grid grid-cols-3 gap-2 max-w-[200px] mx-auto">
                      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(num => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => handleKeyPress(num)}
                          className="h-10 text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 active:scale-95 rounded-lg border border-slate-200 transition cursor-pointer flex items-center justify-center shadow-xs"
                        >
                          {num}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={handleClear}
                        className="h-10 text-[10px] font-bold text-red-600 bg-red-50 hover:bg-red-100 active:scale-95 rounded-lg border border-red-100 transition cursor-pointer flex items-center justify-center"
                      >
                        BATAL
                      </button>
                      <button
                        type="button"
                        onClick={() => handleKeyPress('0')}
                        className="h-10 text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 active:scale-95 rounded-lg border border-slate-200 transition cursor-pointer flex items-center justify-center shadow-xs"
                      >
                        0
                      </button>
                      <button
                        type="button"
                        onClick={handleBackspace}
                        className="h-10 text-[10px] font-bold text-slate-500 bg-slate-100 hover:bg-slate-200 active:scale-95 rounded-lg border border-slate-200 transition cursor-pointer flex items-center justify-center"
                      >
                        HAPUS
                      </button>
                    </div>

                    <div className="flex gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setSelectedUser(null)}
                        className="flex-1 py-2 border border-slate-200 rounded-md text-[10px] font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        Kembali
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSubmitPIN()}
                        disabled={pin.length !== 6}
                        className={`flex-1 py-2 rounded-md text-[10px] font-bold text-white shadow transition cursor-pointer flex items-center justify-center gap-1 ${
                          pin.length === 6
                            ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-200'
                            : 'bg-neutral-300 cursor-not-allowed shadow-none'
                        }`}
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        Verifikasi
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
