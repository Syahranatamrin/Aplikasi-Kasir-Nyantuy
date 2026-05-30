/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Order, User, Outlet, PaymentMethod } from '../types';
import { formatRupiah, formatDate } from '../utils';
import { 
  Lock, CheckCircle2, AlertCircle, Coins, CreditCard, 
  Wallet, RefreshCw, Send, ClipboardList, HelpCircle, ArrowDownCircle, ShieldCheck
} from 'lucide-react';
import { motion } from 'motion/react';

interface ClosingKasirProps {
  orders: Order[];
  currentUser: User;
  users: User[];
  outlets: Outlet[];
}

export interface ClosingLog {
  id: string;
  timestamp: string;
  outletId: number;
  outletName: string;
  staffId: number;
  staffName: string;
  dateStr: string;
  systemCashSales: number;
  systemQrisSales: number;
  systemOjolSales: number;
  qrisDeliveryFeeDeduction: number;
  expectedCashInDrawer: number;
  
  inputCash: number;
  inputQris: number;
  inputOjol: number;
  
  diffCash: number;
  diffQris: number;
  diffOjol: number;
  catatan: string;
}

export default function ClosingKasir({
  orders,
  currentUser,
  users,
  outlets
}: ClosingKasirProps) {
  // Config state
  const [selectedOutletId, setSelectedOutletId] = useState<number>(currentUser.outlet_id || outlets[0].id);
  
  // Pivot default date to demo value '2026-05-30' so database records match
  const [selectedDate, setSelectedDate] = useState<string>('2026-05-30');

  // Input states for Cashier's counted physical funds
  const [inputCash, setInputCash] = useState<number | ''>('');
  const [inputQris, setInputQris] = useState<number | ''>('');
  const [inputOjol, setInputOjol] = useState<number | ''>('');
  const [catatan, setCatatan] = useState('');

  // Closing History logs saved to local storage
  const [closingLogs, setClosingLogs] = useState<ClosingLog[]>(() => {
    const raw = localStorage.getItem('pos_closing_logs');
    return raw ? JSON.parse(raw) : [];
  });

  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // 1. FILTER ORDERS
  // Find completed / Selesai orders matching active outlet and date
  const activeOrders = useMemo(() => {
    return orders.filter(o => 
      o.outlet_id === selectedOutletId && 
      o.status === 'Selesai' && 
      o.created_at.startsWith(selectedDate)
    );
  }, [orders, selectedOutletId, selectedDate]);

  // 2. SYSTEM EXPECTATIONS MATHEMATICAL ALGORITHM
  // A. Total Cash Payments Sales (Tunai / COD)
  const systemCashSales = useMemo(() => {
    return activeOrders
      .filter(o => o.metode_pembayaran === 'Cash')
      .reduce((sum, o) => sum + o.total_bayar, 0);
  }, [activeOrders]);

  // B. Total QRIS Payments Sales
  const systemQrisSales = useMemo(() => {
    return activeOrders
      .filter(o => o.metode_pembayaran === 'QRIS')
      .reduce((sum, o) => sum + o.total_bayar, 0);
  }, [activeOrders]);

  // C. Total E-Wallet Ojol Payments (Ojol Channel driver payments)
  const systemOjolSales = useMemo(() => {
    return activeOrders
      .filter(o => o.metode_pembayaran === 'E-Wallet Ojol' || o.channel === 'Gojek' || o.channel === 'Grab')
      .reduce((sum, o) => sum + o.total_bayar, 0);
  }, [activeOrders]);

  // D. QRIS DELIVERY FEE DEDUCTION (Ongkir QRIS yang ditarik Cash dari laci untuk ongkir kurir/driver)
  // Non-tunai orders that are delivered (Kirim) have delivery fees (ongkir).
  // The customer pays the outlet via QRIS, but the barista/cashier pays the deliverer cash from the drawer.
  const qrisDeliveryFeeDeduction = useMemo(() => {
    return activeOrders
      .filter(o => o.metode_pembayaran === 'QRIS' && o.order_type === 'Kirim')
      .reduce((sum, o) => sum + o.ongkir, 0);
  }, [activeOrders]);

  // E. Final expected cash in hand drawer register: Cash sales minus the paid out delivery fee
  const expectedCashInDrawer = useMemo(() => {
    const result = systemCashSales - qrisDeliveryFeeDeduction;
    return result < 0 ? 0 : result;
  }, [systemCashSales, qrisDeliveryFeeDeduction]);

  // 3. COMPARISON METRICS WITH CASHIER HAND INPUTS
  const cashNum = Number(inputCash) || 0;
  const qrisNum = Number(inputQris) || 0;
  const ojolNum = Number(inputOjol) || 0;

  const diffCash = cashNum - expectedCashInDrawer;
  const diffQris = qrisNum - systemQrisSales;
  const diffOjol = ojolNum - systemOjolSales;

  // Unique list of dates available in orders for selection
  const availableDates = useMemo(() => {
    const datesSet = new Set<string>();
    orders.forEach(o => {
      const d = o.created_at.split('T')[0];
      datesSet.add(d);
    });
    // Add current date if not existing
    datesSet.add('2026-05-30');
    return Array.from(datesSet).sort((a, b) => b.localeCompare(a));
  }, [orders]);

  const handleClearInputs = () => {
    setInputCash('');
    setInputQris('');
    setInputOjol('');
    setCatatan('');
    setErrorMsg('');
  };

  const handlePostClosingLog = (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');

    if (inputCash === '' || inputQris === '' || inputOjol === '') {
      setErrorMsg('Wajib menginput nominal fisik Rp yang dihitung untuk Cash, QRIS, & E-Wallet Ojol!');
      return;
    }

    const matchedOutlet = outlets.find(ot => ot.id === selectedOutletId);
    
    const newLog: ClosingLog = {
      id: `CLS-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
      timestamp: new Date().toISOString(),
      outletId: selectedOutletId,
      outletName: matchedOutlet?.nama_outlet || 'Outlet',
      staffId: currentUser.id,
      staffName: currentUser.nama_user,
      dateStr: selectedDate,
      systemCashSales,
      systemQrisSales,
      systemOjolSales,
      qrisDeliveryFeeDeduction,
      expectedCashInDrawer,
      inputCash: cashNum,
      inputQris: qrisNum,
      inputOjol: ojolNum,
      diffCash,
      diffQris,
      diffOjol,
      catatan: catatan.trim() || 'Penutupan kasir shift reguler selesai.'
    };

    const updatedLogs = [newLog, ...closingLogs];
    setClosingLogs(updatedLogs);
    localStorage.setItem('pos_closing_logs', JSON.stringify(updatedLogs));

    setSuccessMsg(`Closing shift untuk tanggal ${formatIndoDateStr(selectedDate)} di outlet ${matchedOutlet?.nama_outlet} BERHASIL DIKIRIM!`);
    handleClearInputs();
  };

  function formatIndoDateStr(dateStr: string) {
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    return `${parseInt(parts[2], 10)} ${months[parseInt(parts[1], 10) - 1]} ${parts[0]}`;
  }

  return (
    <div className="space-y-6">
      
      {/* Banner */}
      <div className="bg-slate-900 rounded-xl p-5 text-white shadow-md relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1 z-10">
          <span className="text-[9.5px] font-black uppercase tracking-wider bg-orange-600/30 text-orange-400 border border-orange-500/20 px-2 py-0.5 rounded">
            Fungsi Closing Shift
          </span>
          <h2 className="text-base font-extrabold font-sans">Formulir Penutupan Kasir / Closing Shift</h2>
          <p className="text-[10.5px] text-slate-300 max-w-xl font-medium">
            Kasir wajib melakukan rekonsiliasi kas register sebelum serah terima shift. 
            Sistem secara otomatis menghitung ongkir QRIS delivery sebagai pengurang uang cash di laci kasir manual.
          </p>
        </div>
        <div className="z-10 bg-slate-800 p-2.5 rounded-lg border border-slate-700 text-right shrink-0">
          <p className="text-[9px] text-slate-400 font-bold uppercase">Petugas Aktif</p>
          <p className="text-xs font-black text-orange-400">{currentUser.nama_user} ({currentUser.role})</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        {/* Left column: Parameters & Input counted money */}
        <form onSubmit={handlePostClosingLog} className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
          <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5 border-b pb-2.5">
            <ClipboardList className="w-4 h-4 text-orange-500" />
            1. Atur Parameter & Input Uang Fisik Di Laci
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Outlet POS</label>
              <select
                value={selectedOutletId}
                onChange={(e) => setSelectedOutletId(Number(e.target.value))}
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg cursor-pointer font-bold focus:outline-hidden"
              >
                {outlets.map(ot => (
                  <option key={ot.id} value={ot.id}>{ot.nama_outlet}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Tanggal Closing</label>
              <select
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg cursor-pointer font-bold focus:outline-hidden"
              >
                {availableDates.map(d => (
                  <option key={d} value={d}>{formatIndoDateStr(d)}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="bg-orange-50/60 p-3 rounded-lg border border-orange-100 flex items-start gap-2 text-[10.5px] text-orange-850">
            <HelpCircle className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-extrabold uppercase text-[9.5px]">PEMBERITAHUAN ALUR DANA:</p>
              <p className="leading-relaxed font-semibold">
                Setiap order <strong>QRIS</strong> yang diantarkan dengan Kurir (delivery), customer membayar nontunai.Namun, **Uang Cash** sebesar {formatRupiah(10000)} atau lebih diberikan langsung kepada courier partner dari laci kas register. Ini mengurangi saldo cash fisik laci Anda!
              </p>
            </div>
          </div>

          <div className="space-y-3.5">
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">INPUT HASIL HITUNG FISIK (DI LACI DAN EDC):</h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Cash Input */}
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                <label className="block text-[9.5px] font-black uppercase text-slate-500 flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5 text-amber-500" />
                  Fisik Tunai (Cash)
                </label>
                <input
                  type="number"
                  placeholder="Isi Rp tunai fisik"
                  value={inputCash}
                  onChange={(e) => setInputCash(e.target.value === '' ? '' : Math.max(0, Number(e.target.value)))}
                  className="w-full p-2 bg-white rounded border border-slate-200 font-mono text-xs font-bold text-slate-800"
                />
              </div>

              {/* QRIS Input */}
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                <label className="block text-[9.5px] font-black uppercase text-slate-500 flex items-center gap-1">
                  <CreditCard className="w-3.5 h-3.5 text-orange-500" />
                  Jumlah QRIS (EDC)
                </label>
                <input
                  type="number"
                  placeholder="Isi total cetakan QRIS"
                  value={inputQris}
                  onChange={(e) => setInputQris(e.target.value === '' ? '' : Math.max(0, Number(e.target.value)))}
                  className="w-full p-2 bg-white rounded border border-slate-200 font-mono text-xs font-bold text-slate-800"
                />
              </div>

              {/* Ojol Input */}
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                <label className="block text-[9.5px] font-black uppercase text-slate-500 flex items-center gap-1">
                  <Wallet className="w-3.5 h-3.5 text-green-500" />
                  E-Wallet Ojol
                </label>
                <input
                  type="number"
                  placeholder="Isi total merchant ojol"
                  value={inputOjol}
                  onChange={(e) => setInputOjol(e.target.value === '' ? '' : Math.max(0, Number(e.target.value)))}
                  className="w-full p-2 bg-white rounded border border-slate-200 font-mono text-xs font-bold text-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="block text-[9.5px] font-bold text-slate-500 uppercase mb-1">Catatan / Keterangan Serah Terima Shift</label>
              <textarea
                rows={2}
                placeholder="Tulis kondisi laci kasir (misalnya: Uang laci pas, ada selisih karena tip barista, atau kelebihan Rp 2.050)"
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-250 rounded-lg focus:outline-hidden"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg flex items-center gap-2 font-bold animate-pulse">
              <AlertCircle className="w-4 h-4" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 bg-green-55/70 border border-green-200 text-green-700 text-xs rounded-lg flex items-center gap-2 font-bold">
              <CheckCircle2 className="w-4 h-4 text-green-600" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleClearInputs}
              className="px-4 py-2 text-xs border border-slate-350 hover:bg-slate-50 rounded-lg font-bold text-slate-500"
            >
              Reset Input
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-extrabold text-xs rounded-lg tracking-wide shadow-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              KIRIM LAPORAN PENUTUPAN KASIR
            </button>
          </div>
        </form>

        {/* Right column: Calculations comparison sheet */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
          <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5 border-b pb-2.5">
            <ShieldCheck className="w-4 h-4 text-blue-600" />
            2. Lembar Perhitungan Sistem VS Riil
          </h3>

          <div className="text-[11px] bg-slate-50 rounded-lg border border-slate-200 p-3.5 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-500">Jumlah Transaksi Selesai:</span>
              <span className="font-mono font-bold bg-neutral-200 text-neutral-800 px-2 py-0.5 rounded-md text-[10.5px]">
                {activeOrders.length} Trx
              </span>
            </div>

            <div className="divider border-t border-slate-200 my-1" />

            {/* Calculations Breakdown */}
            <div className="space-y-2.5 text-slate-700 font-sans">
              <div className="flex justify-between items-center text-[10.5px]">
                <span className="font-medium text-slate-500">A. Omzet Kassa Tunai (Cash):</span>
                <span className="font-mono font-bold text-slate-900">{formatRupiah(systemCashSales)}</span>
              </div>
              <div className="flex justify-between items-center text-[10.5px] text-red-650 bg-rose-50/60 px-2 py-1 rounded">
                <span className="font-semibold text-rose-800 flex items-center gap-1">
                  <ArrowDownCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                  B. Ongkir Kirim QRIS (Cash Courier):
                </span>
                <span className="font-mono font-bold">- {formatRupiah(qrisDeliveryFeeDeduction)}</span>
              </div>
              <div className="flex justify-between items-center bg-amber-50 border border-amber-200 p-2 rounded text-xs">
                <span className="font-extrabold text-amber-900">Ekspektasi Uang Tunai Laci (A - B):</span>
                <span className="font-mono font-black text-amber-900">{formatRupiah(expectedCashInDrawer)}</span>
              </div>
            </div>

            <div className="divider border-t border-slate-200 my-1" />

            <div className="space-y-2.5 text-slate-700">
              <div className="flex justify-between items-center text-[10.5px]">
                <span>Sistem Rekonsiliasi Nontunai-QRIS:</span>
                <span className="font-mono font-extrabold text-slate-900">{formatRupiah(systemQrisSales)}</span>
              </div>
              <div className="flex justify-between items-center text-[10.5px]">
                <span>Sistem Rekonsiliasi E-Wallet Ojol:</span>
                <span className="font-mono font-extrabold text-slate-900">{formatRupiah(systemOjolSales)}</span>
              </div>
            </div>
          </div>

          {/* Variance (Selisih) Cards */}
          <div className="space-y-3">
            <h4 className="text-[9.5px] font-black text-slate-400 uppercase tracking-widest">VARIANCE / SELISIH REKONSILIASI:</h4>

            <div className="space-y-2">
              {/* Cash Variance */}
              <div className="flex justify-between items-center p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                <div className="font-semibold text-slate-700">Selisih Cash Laci:</div>
                <div className={`font-mono font-extrabold ${
                  diffCash === 0 ? 'text-green-600' : diffCash > 0 ? 'text-blue-600' : 'text-red-600'
                }`}>
                  {diffCash === 0 ? 'OK/Pas' : diffCash > 0 ? `+ ${formatRupiah(diffCash)}` : `- ${formatRupiah(Math.abs(diffCash))}`}
                </div>
              </div>

              {/* QRIS Variance */}
              <div className="flex justify-between items-center p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                <div className="font-semibold text-slate-700">Selisih QRIS:</div>
                <div className={`font-mono font-extrabold ${
                  diffQris === 0 ? 'text-green-600' : diffQris > 0 ? 'text-blue-600' : 'text-red-600'
                }`}>
                  {diffQris === 0 ? 'OK/Pas' : diffQris > 0 ? `+ ${formatRupiah(diffQris)}` : `- ${formatRupiah(Math.abs(diffQris))}`}
                </div>
              </div>

              {/* Ojol Variance */}
              <div className="flex justify-between items-center p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                <div className="font-semibold text-slate-700">Selisih E-Wallet Ojol:</div>
                <div className={`font-mono font-extrabold ${
                  diffOjol === 0 ? 'text-green-600' : diffOjol > 0 ? 'text-blue-600' : 'text-red-600'
                }`}>
                  {diffOjol === 0 ? 'OK/Pas' : diffOjol > 0 ? `+ ${formatRupiah(diffOjol)}` : `- ${formatRupiah(Math.abs(diffOjol))}`}
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Historic Logs Section (Visible to auditing / view) */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex justify-between items-center border-b pb-3 mb-4">
          <h3 className="text-xs font-black text-slate-400 tracking-wider uppercase flex items-center gap-1.5">
            <ClipboardList className="w-4.5 h-4.5 text-blue-600" />
            Riwayat Slip Closing Kasir Disimpan ({closingLogs.length})
          </h3>
          {closingLogs.length > 0 && (
            <button
              onClick={() => {
                if (confirm('Hapus semua histori log closing lokal?')) {
                  localStorage.removeItem('pos_closing_logs');
                  setClosingLogs([]);
                }
              }}
              className="text-[9.5px] text-red-600 font-bold uppercase hover:underline"
            >
              Hapus Semua Riwayat
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600 border-collapse">
            <thead className="bg-slate-50 uppercase text-[9px] font-bold text-slate-400">
              <tr>
                <th className="p-3 border-b border-slate-200">Waktu Closing</th>
                <th className="p-3 border-b border-slate-200">Lokasi / Tanggal Buku</th>
                <th className="p-3 border-b border-slate-200">Staf Kasir</th>
                <th className="p-3 border-b border-slate-200 text-right bg-amber-50/30">Ekspektasi Cash</th>
                <th className="p-3 border-b border-slate-200 text-right bg-orange-50/30">QRIS Sistem</th>
                <th className="p-3 border-b border-slate-200 text-right bg-green-50/30">E-Wallet Sistem</th>
                <th className="p-3 border-b border-slate-200">Selisih Rekonsiliasi</th>
                <th className="p-3 border-b border-slate-200">Catatan Staf</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {closingLogs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400 font-semibold">
                    Belum ada slip historical closing yang di-submit dalam kassa lokal.
                  </td>
                </tr>
              ) : (
                closingLogs.map(log => (
                  <tr key={log.id} className="hover:bg-slate-50 transition">
                    <td className="p-3 font-mono text-[10px] text-slate-500">{formatDate(log.timestamp)}</td>
                    <td className="p-3 font-semibold text-slate-800">
                      <div>{log.outletName}</div>
                      <div className="text-[10px] text-slate-400 leading-normal">{formatIndoDateStr(log.dateStr)}</div>
                    </td>
                    <td className="p-3 font-bold text-slate-700">{log.staffName}</td>
                    
                    {/* Expected cash */}
                    <td className="p-3 text-right font-mono font-bold bg-amber-50/20">
                      <div>{formatRupiah(log.inputCash)}</div>
                      <div className="text-[9px] text-slate-400">Sistem: {formatRupiah(log.expectedCashInDrawer)}</div>
                    </td>

                    {/* QRIS system */}
                    <td className="p-3 text-right font-mono font-bold bg-orange-50/20">
                      <div>{formatRupiah(log.inputQris)}</div>
                      <div className="text-[9px] text-slate-400">Sistem: {formatRupiah(log.systemQrisSales)}</div>
                    </td>

                    {/* E-wallet system */}
                    <td className="p-3 text-right font-mono font-bold bg-green-50/20">
                      <div>{formatRupiah(log.inputOjol)}</div>
                      <div className="text-[9px] text-slate-400">Sistem: {formatRupiah(log.systemOjolSales)}</div>
                    </td>

                    {/* Selisih */}
                    <td className="p-3 font-mono text-[10.5px]">
                      <div className={log.diffCash === 0 ? 'text-green-600' : 'text-rose-600 font-bold'}>
                        Cash: {log.diffCash === 0 ? 'Pas' : log.diffCash > 0 ? `+${formatRupiah(log.diffCash)}` : `-${formatRupiah(Math.abs(log.diffCash))}`}
                      </div>
                      <div className={log.diffQris === 0 ? 'text-green-600' : 'text-rose-600'}>
                        QRIS: {log.diffQris === 0 ? 'Pas' : log.diffQris > 0 ? `+${formatRupiah(log.diffQris)}` : `-${formatRupiah(Math.abs(log.diffQris))}`}
                      </div>
                    </td>

                    <td className="p-3 text-[10.5px] italic text-slate-500 max-w-[150px] truncate" title={log.catatan}>
                      {log.catatan}
                    </td>

                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
