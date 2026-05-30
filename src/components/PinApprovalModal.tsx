/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { User, UserRole } from '../types';
import { ShieldAlert, CheckCircle2, Lock, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface PinApprovalModalProps {
  isOpen: boolean;
  onClose: () => void;
  actionName: string; // e.g. "Membatalkan Pesanan INV-XXXX" or "Mengedit Pesanan"
  users: User[];
  onApproved: (approver: User, reason: string) => void;
}

export default function PinApprovalModal({
  isOpen,
  onClose,
  actionName,
  users,
  onApproved,
}: PinApprovalModalProps) {
  const [pin, setPin] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const allowRoles: UserRole[] = ['Owner', 'Admin', 'SPV_Kasir'];

  const handleKeyPress = (num: string) => {
    if (pin.length < 6) {
      setPin(prev => prev + num);
      setError('');
    }
  };

  const handleBackspace = () => {
    setPin(prev => prev.slice(0, -1));
  };

  const handleClear = () => {
    setPin('');
  };

  const handleVerify = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError('');

    if (pin.length !== 6) {
      setError('PIN harus 6 digit.');
      return;
    }

    if (!reason.trim()) {
      setError('Wajib memasukkan alasan sebelum otorisasi!');
      return;
    }

    // Find custom authorized user with this PIN
    const approver = users.find(u => u.pin_akses === pin && allowRoles.includes(u.role));

    if (approver) {
      setSuccessMsg(`Disetujui oleh: ${approver.nama_user} (${approver.role.replace('_', ' ')})`);
      setTimeout(() => {
        onApproved(approver, reason);
        // Reset state
        setPin('');
        setReason('');
        setSuccessMsg('');
        onClose();
      }, 1200);
    } else {
      setError('Otorisasi Ditolak: PIN tidak cocok dengan Staf Admin atau SPV!');
      setPin('');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-neutral-900/60 backdrop-blur-xs"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            className="relative bg-white w-full max-w-md rounded-xl shadow-xl p-6 border border-slate-200 z-50 flex flex-col gap-4 overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-lg bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center shadow-xs">
                  <Lock className="w-4 h-4 animate-pulse" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Butuh Otorisasi Keamanan</h3>
                  <p className="text-[10.5px] text-slate-500 font-medium">{actionName}</p>
                </div>
              </div>
              <button 
                id="btn-close-pin-modal"
                onClick={onClose} 
                className="p-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-50 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Warning announcement */}
            <div className="p-3 bg-amber-50/70 border border-amber-100 text-slate-700 rounded-lg text-[11px] leading-relaxed">
              <strong>Perhatian:</strong> Perubahan & Pembatalan pesanan saat ini dikunci untuk Kasir. Silakan panggil <strong>Supervisor Kasir</strong> atau <strong>Admin</strong> untuk mengetikkan PIN otorisasi mereka di bawah ini.
            </div>

            {successMsg ? (
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center justify-center py-8 text-center text-green-600"
              >
                <CheckCircle2 className="w-14 h-14 mb-3 text-green-500 animate-bounce" />
                <h4 className="font-bold text-sm">Otorisasi Berhasil!</h4>
                <p className="text-[11px] text-slate-500 mt-1">{successMsg}</p>
              </motion.div>
            ) : (
              <div className="space-y-4">
                {/* Reason Input */}
                <div>
                  <label htmlFor="input-reason" className="block text-[11px] font-bold text-slate-700 mb-1.5">
                    Alasan Perubahan / Pembatalan <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    id="input-reason"
                    rows={2}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Masukkan alasan jelas (Contoh: Salah input rasa oleh kasir, pembeli ganti menu)"
                    className="w-full text-xs p-2.5 bg-slate-50 hover:bg-slate-50/40 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>

                {/* PIN Display */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1.5 text-center">
                    Masukkan PIN SPV / Admin <span className="text-red-500">*</span>
                  </label>
                  <div className="flex justify-center gap-3 py-2">
                    {[...Array(6)].map((_, i) => (
                      <div
                        key={i}
                        className={`w-4 h-4 rounded-full border-2 transition-all ${
                          i < pin.length
                            ? 'bg-blue-600 border-blue-600 scale-110 shadow-md shadow-blue-200'
                            : 'bg-slate-100 border-slate-300'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Error Box */}
                {error && (
                  <div className="flex items-center gap-2 p-2.5 bg-red-50 border border-red-200/50 text-red-700 rounded-lg text-[10.5px] font-semibold">
                    <ShieldAlert className="w-4 h-4 shrink-0 animate-bounce" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Interactive Numpad */}
                <div className="grid grid-cols-3 gap-2 max-w-[240px] mx-auto py-2">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(num => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handleKeyPress(num)}
                      className="h-11 text-sm font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 active:scale-95 rounded-lg border border-slate-200 transition cursor-pointer flex items-center justify-center shadow-xs"
                    >
                      {num}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleClear}
                    className="h-11 text-[10.5px] font-black text-red-600 bg-red-50 hover:bg-red-100 active:scale-95 rounded-lg border border-red-100 transition cursor-pointer flex items-center justify-center"
                  >
                    CLEAR
                  </button>
                  <button
                    type="button"
                    onClick={() => handleKeyPress('0')}
                    className="h-11 text-sm font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 active:scale-95 rounded-lg border border-slate-200 transition cursor-pointer flex items-center justify-center shadow-xs"
                  >
                    0
                  </button>
                  <button
                    type="button"
                    onClick={handleBackspace}
                    className="h-11 text-[10.5px] font-bold text-slate-500 bg-slate-100 hover:bg-slate-200 active:scale-95 rounded-lg border border-slate-200 transition cursor-pointer flex items-center justify-center"
                  >
                    HAPUS
                  </button>
                </div>

                {/* Submit Action */}
                <div className="flex gap-3 pt-3 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 py-2.5 border border-slate-300 rounded-md text-[11px] font-bold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={() => handleVerify()}
                    disabled={pin.length !== 6 || !reason.trim()}
                    className={`flex-1 py-2.5 rounded-md text-[11px] font-bold text-white transition shadow flex items-center justify-center gap-1.5 ${
                      pin.length === 6 && reason.trim()
                        ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-200 cursor-pointer'
                        : 'bg-neutral-300 cursor-not-allowed shadow-none'
                    }`}
                  >
                    <Lock className="w-3.5 h-3.5" />
                    Lakukan Otentikasi
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
