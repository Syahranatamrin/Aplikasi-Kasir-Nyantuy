/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  Order, OrderItem, Product, User, Customer, AuditLog, Bonus, OrderChannel 
} from '../types';
import { 
  TrendingUp, Users, AlertTriangle, ShieldCheck, DollarSign, 
  Layers, LogOut, FileText, Award, Percent, ShoppingCart, HelpCircle, 
  Activity, Plus, Trash2, KeyRound, Store, Coffee, ChevronRight, CheckCircle, Package,
  CreditCard, ArrowDownCircle, Coins
} from 'lucide-react';
import { formatRupiah, formatDate } from '../utils';
import { motion, AnimatePresence } from 'motion/react';

interface DashboardBossJayProps {
  orders: Order[];
  orderItems: OrderItem[];
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  users: User[];
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;
  customers: Customer[];
  auditLogs: AuditLog[];
  bonuses: Bonus[];
}

export default function DashboardBossJay({
  orders,
  orderItems,
  products,
  setProducts,
  users,
  setUsers,
  customers,
  auditLogs,
  bonuses,
}: DashboardBossJayProps) {
  // Main Sub-tabs for Owner
  const [subTab, setSubTab] = useState<'ringkasan' | 'menu' | 'staf'>('ringkasan');

  // Stats calculations
  const totalCompletedOrders = useMemo(() => orders.filter(o => o.status === 'Selesai'), [orders]);
  
  // 1. Omzet Total (Excluding cancelled orders)
  const totalOmzet = useMemo(() => {
    return totalCompletedOrders.reduce((sum, o) => sum + o.total_bayar, 0);
  }, [totalCompletedOrders]);

  // 2. Closing Kasir (Uang Fisik dan Piutang Ojol)
  const totalUangFisik = useMemo(() => {
    return totalCompletedOrders
      .filter(o => o.metode_pembayaran === 'Cash')
      .reduce((sum, o) => sum + o.total_bayar, 0);
  }, [totalCompletedOrders]);

  const totalPiutangOjol = useMemo(() => {
    return totalCompletedOrders
      .filter(o => o.channel === 'Gojek' || o.channel === 'Grab')
      .reduce((sum, o) => sum + o.total_bayar, 0);
  }, [totalCompletedOrders]);

  // QRIS Sales and Ongkir reduction
  const totalQrisSales = useMemo(() => {
    return totalCompletedOrders
      .filter(o => o.metode_pembayaran === 'QRIS')
      .reduce((sum, o) => sum + o.total_bayar, 0);
  }, [totalCompletedOrders]);

  const totalQrisOngkir = useMemo(() => {
    return totalCompletedOrders
      .filter(o => o.metode_pembayaran === 'QRIS' && o.order_type === 'Kirim')
      .reduce((sum, o) => sum + o.ongkir, 0);
  }, [totalCompletedOrders]);

  const expectedCashRegister = useMemo(() => {
    const res = totalUangFisik - totalQrisOngkir;
    return res < 0 ? 0 : res;
  }, [totalUangFisik, totalQrisOngkir]);

  // 3. Marketing Health Indicator
  const marketingNewOnlineCustomersCount = useMemo(() => {
    return orders.filter(o => o.channel === 'Online' && o.is_repeat_order === false).length;
  }, [orders]);

  // 4. Operational Health Indicator
  const operationalCancelRepeatsCount = useMemo(() => {
    return orders.filter(o => o.status === 'Cancel' && o.is_repeat_order === true).length;
  }, [orders]);

  // 5. Channels share
  const channelBreakdown = useMemo(() => {
    const counts = { Online: 0, Offline: 0, Gojek: 0, Grab: 0 };
    const amounts = { Online: 0, Offline: 0, Gojek: 0, Grab: 0 };
    
    totalCompletedOrders.forEach(o => {
      if (counts[o.channel] !== undefined) {
        counts[o.channel] = (counts[o.channel] || 0) + 1;
        amounts[o.channel] = (amounts[o.channel] || 0) + o.total_bayar;
      }
    });
    
    return { counts, amounts };
  }, [totalCompletedOrders]);

  // Sales report periods state
  const [reportPeriodMode, setReportPeriodMode] = useState<'harian' | 'bulanan' | 'tahunan'>('harian');

  // Human friendly Indonesian formats
  const formatIndoDateStr = (dateStr: string) => {
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    const monthIndex = parseInt(parts[1], 10) - 1;
    return `${parseInt(parts[2], 10)} ${months[monthIndex]} ${parts[0]}`;
  };

  const formatIndoMonthStr = (monthStr: string) => {
    const parts = monthStr.split('-');
    if (parts.length !== 2) return monthStr;
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    const monthIndex = parseInt(parts[1], 10) - 1;
    return `${months[monthIndex]} ${parts[0]}`;
  };

  // Grouped Sales reports (Only completed/successful sales counts)
  const dailyReport = useMemo(() => {
    const dataObj: { [dateStr: string]: { dateStr: string; Online: number; Offline: number; Gojek: number; Grab: number; total: number; counts: { Online: number; Offline: number; Gojek: number; Grab: number; total: number } } } = {};
    totalCompletedOrders.forEach(o => {
      const dateKey = o.created_at.split('T')[0];
      if (!dataObj[dateKey]) {
        dataObj[dateKey] = {
          dateStr: dateKey,
          Online: 0,
          Offline: 0,
          Gojek: 0,
          Grab: 0,
          total: 0,
          counts: { Online: 0, Offline: 0, Gojek: 0, Grab: 0, total: 0 }
        };
      }
      if (dataObj[dateKey][o.channel] !== undefined) {
        dataObj[dateKey][o.channel] += o.total_bayar;
        dataObj[dateKey].total += o.total_bayar;
        dataObj[dateKey].counts[o.channel] += 1;
        dataObj[dateKey].counts.total += 1;
      }
    });
    return Object.values(dataObj).sort((a, b) => b.dateStr.localeCompare(a.dateStr));
  }, [totalCompletedOrders]);

  const monthlyReport = useMemo(() => {
    const dataObj: { [monthStr: string]: { monthStr: string; Online: number; Offline: number; Gojek: number; Grab: number; total: number; counts: { Online: number; Offline: number; Gojek: number; Grab: number; total: number } } } = {};
    totalCompletedOrders.forEach(o => {
      const monthKey = o.created_at.substring(0, 7);
      if (!dataObj[monthKey]) {
        dataObj[monthKey] = {
          monthStr: monthKey,
          Online: 0,
          Offline: 0,
          Gojek: 0,
          Grab: 0,
          total: 0,
          counts: { Online: 0, Offline: 0, Gojek: 0, Grab: 0, total: 0 }
        };
      }
      if (dataObj[monthKey][o.channel] !== undefined) {
        dataObj[monthKey][o.channel] += o.total_bayar;
        dataObj[monthKey].total += o.total_bayar;
        dataObj[monthKey].counts[o.channel] += 1;
        dataObj[monthKey].counts.total += 1;
      }
    });
    return Object.values(dataObj).sort((a, b) => b.monthStr.localeCompare(a.monthStr));
  }, [totalCompletedOrders]);

  const yearlyReport = useMemo(() => {
    const dataObj: { [yearStr: string]: { yearStr: string; Online: number; Offline: number; Gojek: number; Grab: number; total: number; counts: { Online: number; Offline: number; Gojek: number; Grab: number; total: number } } } = {};
    totalCompletedOrders.forEach(o => {
      const yearKey = o.created_at.substring(0, 4);
      if (!dataObj[yearKey]) {
        dataObj[yearKey] = {
          yearStr: yearKey,
          Online: 0,
          Offline: 0,
          Gojek: 0,
          Grab: 0,
          total: 0,
          counts: { Online: 0, Offline: 0, Gojek: 0, Grab: 0, total: 0 }
        };
      }
      if (dataObj[yearKey][o.channel] !== undefined) {
        dataObj[yearKey][o.channel] += o.total_bayar;
        dataObj[yearKey].total += o.total_bayar;
        dataObj[yearKey].counts[o.channel] += 1;
        dataObj[yearKey].counts.total += 1;
      }
    });
    return Object.values(dataObj).sort((a, b) => b.yearStr.localeCompare(a.yearStr));
  }, [totalCompletedOrders]);

  // Form states: New Product additions
  const [newProdName, setNewProdName] = useState('');
  const [newProdCategory, setNewProdCategory] = useState('Makanan');
  const [newProdHargaReg, setNewProdHargaReg] = useState(0);
  const [newProdHargaGojek, setNewProdHargaGojek] = useState(0);
  const [newProdHargaGrab, setNewProdHargaGrab] = useState(0);
  const [newProdTersediaReg, setNewProdTersediaReg] = useState(true);
  const [newProdTersediaGojek, setNewProdTersediaGojek] = useState(true);
  const [newProdTersediaGrab, setNewProdTersediaGrab] = useState(true);
  const [prodError, setProdError] = useState('');
  const [prodSuccess, setProdSuccess] = useState('');

  // Form states: New Cashier/Staff additions
  const [newUserName, setNewUserName] = useState('');
  const [newUserRole, setNewUserRole] = useState<'Admin' | 'SPV_Kasir' | 'Kasir'>('Kasir');
  const [newUserPin, setNewUserPin] = useState('');
  const [newUserOutletId, setNewUserOutletId] = useState(2); // Default to Pajaiyang
  const [newUserAvatar, setNewUserAvatar] = useState('🧑‍💻');
  const [userError, setUserError] = useState('');
  const [userSuccess, setUserSuccess] = useState('');

  // Handler to add product (restricted to owner)
  const handleAddProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setProdError('');
    setProdSuccess('');

    if (!newProdName.trim()) {
      setProdError('Nama menu wajib diisi!');
      return;
    }
    if (newProdHargaReg <= 0) {
      setProdError('Harga reguler (Outlet) harus lebih besar dari Rp 0!');
      return;
    }
    if (newProdHargaGojek <= 0) {
      setProdError('Harga Gojek Food harus lebih besar dari Rp 0!');
      return;
    }
    if (newProdHargaGrab <= 0) {
      setProdError('Harga Grab Food harus lebih besar dari Rp 0!');
      return;
    }

    const nextId = products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1;
    const newProduct: Product = {
      id: nextId,
      nama_produk: newProdName,
      harga_reguler: Number(newProdHargaReg),
      harga_gojek: Number(newProdHargaGojek),
      harga_grab: Number(newProdHargaGrab),
      tersedia_reguler: newProdTersediaReg,
      tersedia_gojek: newProdTersediaGojek,
      tersedia_grab: newProdTersediaGrab,
      stok: 999999, // Stock is unlimited
      category: newProdCategory
    };

    setProducts(prev => [...prev, newProduct]);
    setNewProdName('');
    setNewProdHargaReg(0);
    setNewProdHargaGojek(0);
    setNewProdHargaGrab(0);
    setNewProdTersediaReg(true);
    setNewProdTersediaGojek(true);
    setNewProdTersediaGrab(true);
    setProdSuccess(`Menu "${newProduct.nama_produk}" berhasil ditambahkan ke katalog penjualan!`);
  };

  // Handler to delete product
  const handleDeleteProduct = (prodId: number) => {
    const prod = products.find(p => p.id === prodId);
    if (confirm(`Apakah Anda yakin ingin menghapus menu minuman "${prod?.nama_produk}" dari katalog?`)) {
      setProducts(prev => prev.filter(p => p.id !== prodId));
    }
  };

  // Handler to add cashier staff
  const handleAddStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setUserError('');
    setUserSuccess('');

    if (!newUserName.trim()) {
      setUserError('Nama lengkap staf wajib diisi!');
      return;
    }
    if (newUserPin.length !== 6 || !/^\d+$/.test(newUserPin)) {
      setUserError('PIN keamanan wajib berisi 6 digit angka!');
      return;
    }
    
    // Check pin conflicts
    const pinConflict = users.some(u => u.pin_akses === newUserPin);
    if (pinConflict) {
      setUserError('PIN Akses ini sudah digunakan staf lain! Harus unik.');
      return;
    }

    const nextId = users.length > 0 ? Math.max(...users.map(u => u.id)) + 1 : 1;
    const newUser: User = {
      id: nextId,
      nama_user: newUserName,
      role: newUserRole,
      pin_akses: newUserPin,
      outlet_id: newUserOutletId,
      foto_profil: newUserAvatar
    };

    setUsers(prev => [...prev, newUser]);
    setNewUserName('');
    setNewUserPin('');
    setUserSuccess(`Akun untuk kasir baru "${newUser.nama_user}" berhasil onboarded!`);
  };

  // Handler to delete staff
  const handleDeleteStaff = (userId: number) => {
    const targetUser = users.find(u => u.id === userId);
    if (targetUser?.role === 'Owner') {
      alert('Maaf, akun Owner/Pemilik tidak dapat dihapus demi keamanan data!');
      return;
    }

    if (confirm(`Hapus akun staf "${targetUser?.nama_user}"? Staf ini tidak akan bisa login lagi.`)) {
      setUsers(prev => prev.filter(u => u.id !== userId));
    }
  };

  // Live Payroll metrics mapped per staff member
  const staffPayrollList = useMemo(() => {
    return users.map(u => {
      const userBonuses = bonuses.filter(b => b.staff_id === u.id);
      const pendingSum = userBonuses.filter(b => b.status_bonus === 'Pending').reduce((sum, b) => sum + b.nominal_bonus, 0);
      const cairSum = userBonuses.filter(b => b.status_bonus === 'Cair').reduce((sum, b) => sum + b.nominal_bonus, 0);
      return {
        ...u,
        pending: pendingSum,
        cair: cairSum,
        total: pendingSum + cairSum
      };
    });
  }, [users, bonuses]);

  return (
    <div className="space-y-6">
      
      {/* Visual Header Banner */}
      <div className="bg-slate-950 rounded-xl p-6 text-white shadow-lg relative overflow-hidden">
        <div className="relative z-10">
          <span className="text-[10px] font-black uppercase tracking-widest bg-blue-600/20 text-blue-400 border border-blue-500/30 px-2.5 py-1 rounded">
            Laporan Pemilik / Owner Dashboard
          </span>
          <h2 className="text-xl font-bold mt-2 font-sans tracking-tight">Selamat Datang Pemimpin, Boss Jay!</h2>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Sistem POS terintegrasi payroll & CRM. Hak akses khusus Owner untuk memantau omzet, menginput menu/paket baru, serta mendaftarkan/menghapus akun kasir individu.
          </p>
        </div>
        <div className="absolute right-0 bottom-0 opacity-5 translate-y-6 translate-x-3 pointer-events-none">
          <Activity className="w-56 h-56" />
        </div>
      </div>

      {/* DASHBOARD OWNER CONTROLS / SUBTABS */}
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => setSubTab('ringkasan')}
          className={`px-5 py-3 text-xs font-bold transition-all border-b-2 cursor-pointer flex items-center gap-1.5 ${
            subTab === 'ringkasan'
              ? 'border-blue-600 text-blue-600 bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          RINGKASAN & OMZET OUTLET
        </button>
        <button
          onClick={() => setSubTab('staf')}
          className={`px-5 py-3 text-xs font-bold transition-all border-b-2 cursor-pointer flex items-center gap-1.5 ${
            subTab === 'staf'
              ? 'border-blue-600 text-blue-600 bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Users className="w-4 h-4" />
          KELOLA PENDAFTARAN KASIR & PAYROLL
        </button>
        <button
          onClick={() => setSubTab('menu')}
          className={`px-5 py-3 text-xs font-bold transition-all border-b-2 cursor-pointer flex items-center gap-1.5 ${
            subTab === 'menu'
              ? 'border-blue-600 text-blue-600 bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Package className="w-4 h-4" />
          KELOLA MENU MINUMAN & PAKET
        </button>
      </div>

      {/* RENDER ACTIVE TAB BODY */}
      <div className="space-y-6">

        {/* --- TAB 1: SUMMARY --- */}
        {subTab === 'ringkasan' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {/* Total Omzet */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Omzet Selesai</span>
                  <h3 className="text-base font-bold text-slate-800 mt-1">{formatRupiah(totalOmzet)}</h3>
                  <p className="text-[10px] text-emerald-600 font-semibold mt-1">✓ {totalCompletedOrders.length} Pesanan Selesai</p>
                </div>
                <span className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100 italic shrink-0">
                  <DollarSign className="w-5 h-5" />
                </span>
              </div>

              {/* Nontunai-QRIS */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Omzet Nontunai-QRIS</span>
                  <h3 className="text-base font-bold text-orange-650 mt-1">{formatRupiah(totalQrisSales)}</h3>
                  <p className="text-[10px] text-slate-500 font-semibold mt-1">Laporan QRIS masuk</p>
                </div>
                <span className="w-10 h-10 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center border border-orange-100 shrink-0">
                  <CreditCard className="w-5 h-5" />
                </span>
              </div>

              {/* Potongan Ongkir QRIS */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-rose-500 uppercase">Deduction Ongkir QRIS</span>
                  <h3 className="text-base font-bold text-rose-600 mt-1">- {formatRupiah(totalQrisOngkir)}</h3>
                  <p className="text-[10px] text-slate-500 font-semibold mt-1">Cash bayar kurir laci</p>
                </div>
                <span className="w-10 h-10 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-100 shrink-0">
                  <ArrowDownCircle className="w-5 h-5" />
                </span>
              </div>

              {/* Expected Net Tunai */}
              <div className="bg-amber-50/60 rounded-xl border border-amber-200 p-5 shadow-xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-amber-800 uppercase">Ekspektasi Kas Laci (Net)</span>
                  <h3 className="text-base font-extrabold text-amber-900 mt-1">{formatRupiah(expectedCashRegister)}</h3>
                  <p className="text-[10px] text-amber-700 font-semibold mt-1">Tunai murni wajib laci</p>
                </div>
                <span className="w-10 h-10 rounded-lg bg-amber-100 text-amber-805 text-amber-800 flex items-center justify-center border border-amber-200 shrink-0">
                  <Coins className="w-5 h-5" />
                </span>
              </div>

              {/* Closing: Total Uang Fisik */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Uang Fisik (Tunai Bruto)</span>
                  <h3 className="text-base font-bold text-slate-800 mt-1">{formatRupiah(totalUangFisik)}</h3>
                  <p className="text-[10px] text-slate-500 font-semibold mt-1">Total tunai bruto system</p>
                </div>
                <span className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100 shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </span>
              </div>

              {/* Closing: Piutang Ojol */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Piutang Ojol</span>
                  <h3 className="text-base font-bold text-slate-800 mt-1">{formatRupiah(totalPiutangOjol)}</h3>
                  <p className="text-[10px] text-slate-500 font-semibold mt-1">Omzet Grab/Gojek E-Wallet</p>
                </div>
                <span className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100 shrink-0">
                  <Layers className="w-5 h-5" />
                </span>
              </div>

              {/* CRM Customers total */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex items-center justify-between md:col-span-1 lg:col-span-2">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Pelanggan CRM Registered</span>
                  <h3 className="text-base font-bold text-slate-800 mt-1">{customers.length} Member</h3>
                  <p className="text-[10px] text-blue-600 font-semibold mt-1 font-mono">Loyalty points system</p>
                </div>
                <span className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-105 shrink-0">
                  <Users className="w-5 h-5" />
                </span>
              </div>
            </div>

            {/* HEALTH STATUS INDICATORS BY BOSS JAY SPECS */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Marketing Campaign Health Check */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3.5 relative overflow-hidden">
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider">Laporan Pemasaran (Marketing Check)</h4>
                    <h3 className="text-sm font-bold text-slate-800 mt-1">Order Online Baru (Non-Repeat)</h3>
                  </div>
                  <span className={`text-[10px] font-bold py-1 px-2.5 rounded ${
                    marketingNewOnlineCustomersCount >= 2 
                      ? 'bg-green-50 text-green-600 border border-green-200' 
                      : 'bg-red-50 text-red-600 border border-red-200 animate-pulse'
                  }`}>
                    {marketingNewOnlineCustomersCount >= 2 ? 'KAMPANYE SEHAT' : 'KAMPANYE TURUN?'}
                  </span>
                </div>

                <div className="flex items-center gap-4 bg-slate-50/70 p-3 rounded-lg border border-slate-200">
                  <span className="text-3xl font-black text-blue-600 font-mono">{marketingNewOnlineCustomersCount}</span>
                  <div className="text-[11px] text-slate-600 flex-1 leading-normal">
                    Jumlah customer baru yang memesan via channel <strong>Online</strong> berjumlah <strong>{marketingNewOnlineCustomersCount}</strong> orang. 
                    {marketingNewOnlineCustomersCount < 2 
                      ? ' Peringatan: Aktivitas promo atau iklan sosmed kemungkinan kurang optimal karena minim customer baru!' 
                      : ' Bagus: Strategi akuisisi marketing online sedang bekerja optimal.'
                    }
                  </div>
                </div>

                <div className="text-[9.5px] text-slate-400 font-medium font-mono">
                  * Logika Boss Jay: <code className="bg-slate-100 px-1 font-mono rounded">COUNT order baru (is_repeat_order = FALSE) di channel Online</code>
                </div>
              </div>

              {/* Operational Quality Health Check */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3.5 relative overflow-hidden">
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider">Performa Operasional (Quality Check)</h4>
                    <h3 className="text-sm font-bold text-slate-800 mt-1">Repeat Customer Cancelled (Void)</h3>
                  </div>
                  <span className={`text-[10px] font-bold py-1 px-2.5 rounded ${
                    operationalCancelRepeatsCount > 0 
                      ? 'bg-rose-50 text-rose-600 border border-rose-200 animate-pulse' 
                      : 'bg-green-50 text-green-600 border border-green-200'
                  }`}>
                    {operationalCancelRepeatsCount > 0 ? 'OPERASIONAL BERMASALAH' : 'OPERASIONAL PRIMA'}
                  </span>
                </div>

                <div className="flex items-center gap-4 bg-slate-50/70 p-3 rounded-lg border border-slate-200">
                  <span className={`text-3xl font-black font-mono ${operationalCancelRepeatsCount > 0 ? 'text-rose-600' : 'text-green-600'}`}>
                    {operationalCancelRepeatsCount}
                  </span>
                  <div className="text-[11px] text-slate-600 flex-1 leading-normal">
                    Jumlah order pelanggan setia (Repeat Order) yang di-cancel berjumlah <strong>{operationalCancelRepeatsCount}</strong> pesanan. 
                    {operationalCancelRepeatsCount > 0 
                      ? ' Peringatan Kritis! Pelanggan loyal meminta cancel menunjukkan kemungkinan barista lambat atau admin salah menginput rasa menu!' 
                      : ' Sempurna! Nol komplain pembatalan dari pelanggan loyal Anda.'
                    }
                  </div>
                </div>

                <div className="text-[9.5px] text-slate-400 font-medium font-mono">
                  * Logika Boss Jay: <code className="bg-slate-100 px-1 font-mono rounded">COUNT order lama (is_repeat_order = TRUE) dengan Status = Cancel</code>
                </div>
              </div>
            </div>

            {/* PERIODIC SALES REPORT & CHANNELS */}
            <div id="periodic-sales-report" className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-slate-100 gap-3">
                <div>
                  <h3 className="text-xs font-black text-slate-400 tracking-wider uppercase flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-emerald-600" />
                    Laporan Penjualan Periodik & Saluran Channel
                  </h3>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    Laporan periodik omzet penjualan riil (Harian, Bulanan, Tahunan) dihitung otomatis per channel pesanan Anda.
                  </p>
                </div>
                {/* Period Mode Select Buttons */}
                <div className="flex items-center bg-slate-100 p-1 rounded-lg self-start sm:self-auto border border-slate-250">
                  <button
                    type="button"
                    onClick={() => setReportPeriodMode('harian')}
                    className={`px-3 py-1.5 text-[9.5px] font-bold rounded-md transition cursor-pointer flex items-center gap-1 ${
                      reportPeriodMode === 'harian'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-500 bg-transparent hover:text-slate-700'
                    }`}
                  >
                    📅 HARIAN
                  </button>
                  <button
                    type="button"
                    onClick={() => setReportPeriodMode('bulanan')}
                    className={`px-3 py-1.5 text-[9.5px] font-bold rounded-md transition cursor-pointer flex items-center gap-1 ${
                      reportPeriodMode === 'bulanan'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-500 bg-transparent hover:text-slate-700'
                    }`}
                  >
                    📆 BULANAN
                  </button>
                  <button
                    type="button"
                    onClick={() => setReportPeriodMode('tahunan')}
                    className={`px-3 py-1.5 text-[9.5px] font-bold rounded-md transition cursor-pointer flex items-center gap-1 ${
                      reportPeriodMode === 'tahunan'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-500 bg-transparent hover:text-slate-700'
                    }`}
                  >
                    ⭐ TAHUNAN
                  </button>
                </div>
              </div>

              {/* TAB CONTENT: HARIAN */}
              {reportPeriodMode === 'harian' && (
                <div className="mt-4 overflow-x-auto">
                  {dailyReport.length === 0 ? (
                    <p className="text-slate-400 text-xs text-center py-6 font-semibold">Belum ada transaksi harian tercatat.</p>
                  ) : (
                    <table className="w-full text-left text-xs border-collapse font-sans">
                      <thead className="bg-slate-50 font-bold uppercase text-[9.5px] text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="p-3">Tanggal Hari</th>
                          <th className="p-3 text-right bg-orange-50/40 text-orange-700 pl-4">Online (Admin)</th>
                          <th className="p-3 text-right bg-amber-50/40 text-amber-800 pl-4">Offline (Kasir)</th>
                          <th className="p-3 text-right bg-green-50/40 text-green-700 pl-4">🛵 Gojek</th>
                          <th className="p-3 text-right bg-emerald-50/40 text-emerald-705 text-emerald-700 pl-4">🟢 Grab</th>
                          <th className="p-3 text-right bg-slate-100/50 text-slate-850 font-black pl-4">Total Omzet Penjualan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 text-slate-700">
                        {dailyReport.map(r => (
                          <tr key={r.dateStr} className="hover:bg-slate-50 transition">
                            <td className="p-3 font-bold text-slate-800 font-mono">
                              {formatIndoDateStr(r.dateStr)}
                            </td>
                            <td className="p-3 text-right text-orange-700 font-mono font-medium">
                              <span className="font-bold">{formatRupiah(r.Online)}</span>
                              <span className="block text-[9.5px] text-slate-400 font-sans mt-0.5">{r.counts.Online} trx</span>
                            </td>
                            <td className="p-3 text-right text-amber-700 font-mono font-medium">
                              <span className="font-bold">{formatRupiah(r.Offline)}</span>
                              <span className="block text-[9.5px] text-slate-400 font-sans mt-0.5">{r.counts.Offline} trx</span>
                            </td>
                            <td className="p-3 text-right text-green-700 font-mono font-medium">
                              <span className="font-bold">{formatRupiah(r.Gojek)}</span>
                              <span className="block text-[9.5px] text-slate-400 font-sans mt-0.5">{r.counts.Gojek} trx</span>
                            </td>
                            <td className="p-3 text-right text-emerald-700 font-mono font-medium">
                              <span className="font-bold">{formatRupiah(r.Grab)}</span>
                              <span className="block text-[9.5px] text-slate-400 font-sans mt-0.5">{r.counts.Grab} trx</span>
                            </td>
                            <td className="p-3 text-right bg-slate-50/30 font-mono">
                              <span className="font-black text-slate-900">{formatRupiah(r.total)}</span>
                              <span className="block text-[9.5px] text-slate-400 font-sans mt-0.5 font-bold">{r.counts.total} trx total</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {/* TAB CONTENT: BULANAN */}
              {reportPeriodMode === 'bulanan' && (
                <div className="mt-4 overflow-x-auto">
                  {monthlyReport.length === 0 ? (
                    <p className="text-slate-400 text-xs text-center py-6 font-semibold">Belum ada transaksi bulanan tercatat.</p>
                  ) : (
                    <table className="w-full text-left text-xs border-collapse font-sans">
                      <thead className="bg-slate-50 font-bold uppercase text-[9.5px] text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="p-3">Periode Bulan</th>
                          <th className="p-3 text-right bg-orange-50/40 text-orange-700 pl-4">Online (Admin)</th>
                          <th className="p-3 text-right bg-amber-50/40 text-amber-800 pl-4">Offline (Kasir)</th>
                          <th className="p-3 text-right bg-green-50/40 text-green-700 pl-4">🛵 Gojek</th>
                          <th className="p-3 text-right bg-emerald-50/40 text-emerald-705 text-emerald-700 pl-4">🟢 Grab</th>
                          <th className="p-3 text-right bg-slate-100/50 text-slate-850 font-black pl-4">Total Omzet Penjualan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 text-slate-700">
                        {monthlyReport.map(r => (
                          <tr key={r.monthStr} className="hover:bg-slate-50 transition">
                            <td className="p-3 font-bold text-slate-800 font-mono">
                              {formatIndoMonthStr(r.monthStr)}
                            </td>
                            <td className="p-3 text-right text-orange-700 font-mono font-medium">
                              <span className="font-bold">{formatRupiah(r.Online)}</span>
                              <span className="block text-[9.5px] text-slate-400 font-sans mt-0.5">{r.counts.Online} trx</span>
                            </td>
                            <td className="p-3 text-right text-amber-700 font-mono font-medium">
                              <span className="font-bold">{formatRupiah(r.Offline)}</span>
                              <span className="block text-[9.5px] text-slate-400 font-sans mt-0.5">{r.counts.Offline} trx</span>
                            </td>
                            <td className="p-3 text-right text-green-700 font-mono font-medium">
                              <span className="font-bold">{formatRupiah(r.Gojek)}</span>
                              <span className="block text-[9.5px] text-slate-400 font-sans mt-0.5">{r.counts.Gojek} trx</span>
                            </td>
                            <td className="p-3 text-right text-emerald-700 font-mono font-medium">
                              <span className="font-bold">{formatRupiah(r.Grab)}</span>
                              <span className="block text-[9.5px] text-slate-400 font-sans mt-0.5">{r.counts.Grab} trx</span>
                            </td>
                            <td className="p-3 text-right bg-slate-50/30 font-mono">
                              <span className="font-black text-slate-900">{formatRupiah(r.total)}</span>
                              <span className="block text-[9.5px] text-slate-400 font-sans mt-0.5 font-bold">{r.counts.total} trx total</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {/* TAB CONTENT: TAHUNAN */}
              {reportPeriodMode === 'tahunan' && (
                <div className="mt-4 overflow-x-auto">
                  {yearlyReport.length === 0 ? (
                    <p className="text-slate-400 text-xs text-center py-6 font-semibold">Belum ada transaksi tahunan tercatat.</p>
                  ) : (
                    <table className="w-full text-left text-xs border-collapse font-sans">
                      <thead className="bg-slate-50 font-bold uppercase text-[9.5px] text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="p-3">Periode Tahun</th>
                          <th className="p-3 text-right bg-orange-50/40 text-orange-700 pl-4">Online (Admin)</th>
                          <th className="p-3 text-right bg-amber-50/40 text-amber-805 text-amber-800 pl-4">Offline (Kasir)</th>
                          <th className="p-3 text-right bg-green-50/40 text-green-700 pl-4">🛵 Gojek</th>
                          <th className="p-3 text-right bg-emerald-50/40 text-emerald-705 text-emerald-700 pl-4">🟢 Grab</th>
                          <th className="p-3 text-right bg-slate-100/50 text-slate-850 font-black pl-4">Total Omzet Penjualan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 text-slate-700">
                        {yearlyReport.map(r => (
                          <tr key={r.yearStr} className="hover:bg-slate-50 transition">
                            <td className="p-3 font-bold text-slate-800 font-mono">
                              {r.yearStr}
                            </td>
                            <td className="p-3 text-right text-orange-700 font-mono font-medium">
                              <span className="font-bold">{formatRupiah(r.Online)}</span>
                              <span className="block text-[9.5px] text-slate-400 font-sans mt-0.5">{r.counts.Online} trx</span>
                            </td>
                            <td className="p-3 text-right text-amber-700 font-mono font-medium">
                              <span className="font-bold">{formatRupiah(r.Offline)}</span>
                              <span className="block text-[9.5px] text-slate-400 font-sans mt-0.5">{r.counts.Offline} trx</span>
                            </td>
                            <td className="p-3 text-right text-green-700 font-mono font-medium">
                              <span className="font-bold">{formatRupiah(r.Gojek)}</span>
                              <span className="block text-[9.5px] text-slate-400 font-sans mt-0.5">{r.counts.Gojek} trx</span>
                            </td>
                            <td className="p-3 text-right text-emerald-700 font-mono font-medium">
                              <span className="font-bold">{formatRupiah(r.Grab)}</span>
                              <span className="block text-[9.5px] text-slate-400 font-sans mt-0.5">{r.counts.Grab} trx</span>
                            </td>
                            <td className="p-3 text-right bg-slate-50/30 font-mono">
                              <span className="font-black text-slate-900">{formatRupiah(r.total)}</span>
                              <span className="block text-[9.5px] text-slate-400 font-sans mt-0.5 font-bold">{r.counts.total} trx total</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}
            </div>

            {/* CHANNEL SHARE GRAPH */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
                <div>
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-4">Penjualan per Saluran (Channel Breakdown)</h3>
                  <div className="space-y-4">
                    {(['Offline', 'Online', 'Gojek', 'Grab'] as OrderChannel[]).map(ch => {
                      const amount = channelBreakdown.amounts[ch] || 0;
                      const count = channelBreakdown.counts[ch] || 0;
                      const pct = totalOmzet > 0 ? Math.round((amount / totalOmzet) * 100) : 0;
                      
                      let barColor = 'bg-amber-500'; // Offline
                      if (ch === 'Online') barColor = 'bg-orange-500';
                      if (ch === 'Gojek') barColor = 'bg-green-600';
                      if (ch === 'Grab') barColor = 'bg-emerald-600';

                      return (
                        <div key={ch} className="space-y-1">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-bold text-slate-700">{ch} ({count} trx)</span>
                            <span className="font-extrabold text-slate-900">{formatRupiah(amount)} ({pct}%)</span>
                          </div>
                          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                            <div className={`h-full ${barColor}`} style={{ width: `${Math.max(5, pct)}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 mt-4 text-[10.5px] text-slate-400 text-center leading-relaxed">
                  Porsi ojol memiliki markup harga otomatis. Omzet dihitung eksklusif dari pesanan yang sukses di-closing.
                </div>
              </div>

              {/* PAYROLL SUMMARY VIEW */}
              <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
                <div className="flex justify-between items-center mb-3">
                  <div>
                    <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider">Laporan Payroll Komisi Staf & Admin (Live)</h3>
                    <p className="text-[10px] text-slate-500 mt-0.5">Penghitungan komisi 1% atas pesanan sukses + bonus Rp 1.000 flat per item paket.</p>
                  </div>
                  <span className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
                    <Award className="w-4 h-4" />
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 font-bold uppercase text-[9.5px] text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="p-3">Nama Anggota Staf</th>
                        <th className="p-3">Role Struktur</th>
                        <th className="p-3 text-right">Bonus Belum Cair (Pending)</th>
                        <th className="p-4 text-right">Bonus Cair (Selesai)</th>
                        <th className="p-3 text-right">Akumulasi Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-slate-700">
                      {staffPayrollList.map(st => (
                        <tr key={st.id} className="hover:bg-slate-50/50 transition">
                          <td className="p-3 font-bold text-slate-800 flex items-center gap-1.5">
                            <span>{st.foto_profil || '👤'}</span>
                            <span>{st.nama_user}</span>
                          </td>
                          <td className="p-3">
                            <span className="text-[9.5px] font-bold px-1.5 py-0.5 bg-slate-100 rounded text-slate-600 uppercase border border-slate-200">
                              {st.role.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="p-3 text-right font-semibold text-amber-600">
                            {formatRupiah(st.pending)}
                          </td>
                          <td className="p-4 text-right font-bold text-emerald-600 bg-emerald-50/20">
                            {formatRupiah(st.cair)}
                          </td>
                          <td className="p-3 text-right font-bold text-blue-600">
                            {formatRupiah(st.total)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* FRAUD PROTECTION LOGS */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider">Laporan Audit Pembatalan & Void (Fraud Prevention)</h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">Sistem memonitor tiap pembatalan / pengubahan yang diotorisasi oleh Supervisor atau Admin.</p>
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider bg-rose-50 text-rose-600 px-2 py-0.5 rounded border border-rose-200 font-mono">
                  Audit Security Log
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 font-bold uppercase text-[9px] text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="p-3">Waktu Terjadi</th>
                      <th className="p-3">ID Invoice</th>
                      <th className="p-3">Otorisator Keamanan (Authorized User)</th>
                      <th className="p-3">Jenis Tindakan</th>
                      <th className="p-3">Memo Detail / Alasan Tindakan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-700">
                    {auditLogs.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-slate-400 font-semibold">
                          Tidak ada aktivitas pembatalan atau perubahan terdeteksi. Sistem aman.
                        </td>
                      </tr>
                    ) : (
                      auditLogs.map(log => {
                        const executor = users.find(u => u.id === log.user_id);
                        const relatedOrder = orders.find(o => o.id === log.order_id);
                        
                        return (
                          <tr key={log.id} className="hover:bg-slate-50/50 transition">
                            <td className="p-3 font-mono text-[10px] text-slate-500 whitespace-nowrap">
                              {formatDate(log.waktu)}
                            </td>
                            <td className="p-3 font-mono font-bold text-slate-800">
                              {relatedOrder?.nomor_invoice || `ORDER ID #${log.order_id}`}
                            </td>
                            <td className="p-3">
                              <div className="flex items-center gap-1">
                                <span className="w-4 h-4 rounded bg-blue-100 flex items-center justify-center text-[10px]">
                                  {executor?.foto_profil || '👤'}
                                </span>
                                <span className="font-bold text-slate-800">{executor?.nama_user || 'Staf'}</span>
                                <span className="text-[8px] font-bold bg-slate-100 text-slate-600 px-1 rounded">
                                  {executor?.role}
                                </span>
                              </div>
                            </td>
                            <td className="p-3 whitespace-nowrap">
                              {log.aksi === 'CANCEL_ORDER' ? (
                                <span className="bg-rose-100 text-rose-700 font-bold text-[9px] px-1.5 py-0.5 rounded uppercase">
                                  PEMBATALAN VOID
                                </span>
                              ) : (
                                <span className="bg-amber-100 text-amber-700 font-bold text-[9px] px-1.5 py-0.5 rounded uppercase">
                                  DIEDIT / MODIFIKASI
                                </span>
                              )}
                            </td>
                            <td className="p-3 font-medium italic text-slate-600 max-w-sm truncate whitespace-normal leading-relaxed">
                              "{log.alasan}"
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* CENTRAL CLOSING SHIFT AUDIT LOGS BY OWNER */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
              <div className="flex justify-between items-center border-b pb-3 mb-4">
                <div>
                  <h3 className="text-xs font-black text-slate-400 tracking-wider uppercase flex items-center gap-1.5 font-sans">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 animate-pulse" />
                    Buku Audit Laporan Closing Shift Kasir (Reconciliation Ledger)
                  </h3>
                  <p className="text-[10px] text-slate-500 mt-0.5 font-medium">Pantau kesesuaian uang kas laci riil, EDC QRIS, dan E-Wallet ojol per tanggal buku outlet.</p>
                </div>
              </div>

              <div className="overflow-x-auto text-[11px]">
                <table className="w-full text-left text-xs text-slate-600 border-collapse">
                  <thead className="bg-slate-50 uppercase text-[9px] font-bold text-slate-400">
                    <tr>
                      <th className="p-3">Waktu Input</th>
                      <th className="p-3">Lokasi / Tanggal Buku</th>
                      <th className="p-3">Nama Kasir</th>
                      <th className="p-3 text-right bg-amber-50/40 text-amber-900">Expected Cash Laci</th>
                      <th className="p-3 text-right bg-amber-100/30 text-amber-900">Fisik Cash (Counted)</th>
                      <th className="p-3 text-right text-orange-900 bg-orange-50/20">EDC QRIS (Sistem)</th>
                      <th className="p-3 text-right text-orange-950 bg-orange-100/20">EDC QRIS (Counted)</th>
                      <th className="p-3 text-right text-green-905 bg-green-50/10">Selisih Reconcile</th>
                      <th className="p-3">Memo Audit / Keterangan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(() => {
                      const rawLogs = localStorage.getItem('pos_closing_logs');
                      const parsedLogs = rawLogs ? JSON.parse(rawLogs) : [];
                      
                      if (parsedLogs.length === 0) {
                        return (
                          <tr>
                            <td colSpan={9} className="p-8 text-center text-slate-400 font-bold italic">
                              Rincian closing kosong. Kasir belum melakukan serah terima shift hari ini.
                            </td>
                          </tr>
                        );
                      }
                      
                      return parsedLogs.map((log: any) => (
                        <tr key={log.id} className="hover:bg-slate-50 transition">
                          <td className="p-3 font-mono text-[10px] text-slate-400 whitespace-nowrap">{formatDate(log.timestamp)}</td>
                          <td className="p-3">
                            <div className="font-bold text-slate-800 whitespace-nowrap">{log.outletName}</div>
                            <div className="text-[10px] text-slate-450 whitespace-nowrap">{log.dateStr}</div>
                          </td>
                          <td className="p-3 font-bold text-slate-700 whitespace-nowrap">{log.staffName}</td>
                          <td className="p-3 text-right font-mono text-slate-600 bg-amber-50/20">{formatRupiah(log.expectedCashInDrawer)}</td>
                          <td className="p-3 text-right font-mono font-black text-slate-900 bg-amber-100/10">{formatRupiah(log.inputCash)}</td>
                          <td className="p-3 text-right font-mono text-slate-600 bg-orange-50/10">{formatRupiah(log.systemQrisSales)}</td>
                          <td className="p-3 text-right font-mono font-extrabold text-slate-900 bg-orange-100/10">{formatRupiah(log.inputQris)}</td>
                          <td className="p-3 font-mono">
                            <div className={`font-bold whitespace-nowrap ${log.diffCash === 0 ? 'text-green-600' : log.diffCash > 0 ? 'text-blue-600' : 'text-red-650'}`}>
                              Cash: {log.diffCash === 0 ? 'Pas' : log.diffCash > 0 ? `+${formatRupiah(log.diffCash)}` : `-${formatRupiah(Math.abs(log.diffCash))}`}
                            </div>
                            <div className={`text-[10.5px] whitespace-nowrap ${log.diffQris === 0 ? 'text-green-600' : 'text-red-500 font-bold'}`}>
                              QRIS: {log.diffQris === 0 ? 'Pas' : log.diffQris > 0 ? `+${formatRupiah(log.diffQris)}` : `-${formatRupiah(Math.abs(log.diffQris))}`}
                            </div>
                          </td>
                          <td className="p-3 text-[10.5px] italic text-slate-500 max-w-[140px] truncate" title={log.catatan}>{log.catatan}</td>
                        </tr>
                      ));
                    })()}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* --- TAB 2: STAFF & PAYROLL CREATION --- */}
        {subTab === 'staf' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left side: Add New Cashier Form */}
            <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 shadow-xs h-fit">
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-blue-600" />
                Daftarkan Kasir / Staff Baru
              </h3>
              <p className="text-[10.5px] text-slate-500 mb-4 font-semibold leading-relaxed">
                Di wajibkan memiliki nama & akun kasir pribadi untuk masing-masing staf agar perolehan omzet dan bonus payroll terintegrasi dengan akurat.
              </p>

              <form onSubmit={handleAddStaffSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Nama Lengkap Kasir</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Diana Kasir, Randi Kasir"
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    className="w-full p-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden font-bold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">PIN Keamanan (6 Digit)</label>
                    <input
                      type="password"
                      maxLength={6}
                      required
                      placeholder="PIN 6 angka"
                      value={newUserPin}
                      onChange={(e) => setNewUserPin(e.target.value.replace(/\D/g, ''))}
                      className="w-full p-2 text-xs bg-slate-50 border border-slate-200 rounded-lg tracking-widest text-center font-mono focus:outline-hidden font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Role Jabatan</label>
                    <select
                      value={newUserRole}
                      onChange={(e) => setNewUserRole(e.target.value as any)}
                      className="w-full p-2 text-xs bg-slate-50 border border-slate-200 rounded-lg cursor-pointer focus:outline-hidden font-bold text-slate-800"
                    >
                      <option value="Kasir">Staff Kasir</option>
                      <option value="SPV_Kasir">Supervisor SPV</option>
                      <option value="Admin">Admin Keuangan</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Lokasi Outlet Kerja</label>
                    <select
                      value={newUserOutletId}
                      onChange={(e) => setNewUserOutletId(Number(e.target.value))}
                      className="w-full p-2 text-xs bg-slate-50 border border-slate-200 rounded-lg cursor-pointer focus:outline-hidden font-bold text-slate-700"
                    >
                      <option value={1}>Cabang Urip Pusat</option>
                      <option value={2}>Cabang Pajaiyang</option>
                      <option value={3}>Cabang Pettarani</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Avatar Emoji</label>
                    <div className="flex gap-1.5">
                      {['🧑‍💻', '👩‍💻', '👨‍💼', '👩‍💼', '🦸', '🐱'].map(em => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => setNewUserAvatar(em)}
                          className={`w-8 h-8 rounded text-sm transition flex items-center justify-center ${
                            newUserAvatar === em ? 'bg-blue-600 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                          }`}
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {userError && (
                  <p className="text-[10.5px] text-red-500 font-bold bg-red-50 p-2 rounded border border-red-100 flex items-center gap-1">
                    ⚠️ {userError}
                  </p>
                )}

                {userSuccess && (
                  <p className="text-[10.5px] text-green-700 font-bold bg-green-50 p-2 rounded border border-green-100 flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5 text-green-600" />
                    {userSuccess}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  DAFTARKAN AKUN KASIR
                </button>
              </form>
            </div>

            {/* Right side: Interactive Staffing Directory */}
            <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3">
                Direktori Staff Terdaftar & Total Bonus Payroll
              </h3>
              
              <div className="space-y-2.5 max-h-[390px] overflow-y-auto pr-1">
                {staffPayrollList.map(st => {
                  const isOwner = st.role === 'Owner';
                  return (
                    <div 
                      key={st.id} 
                      className={`flex items-center justify-between p-3.5 rounded-lg border transition ${
                        isOwner ? 'bg-slate-50 border-slate-250 border-dashed' : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-10 h-10 rounded bg-slate-100 text-xl border border-slate-200 flex items-center justify-center">
                          {st.foto_profil || '👤'}
                        </span>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h4 className="text-xs font-bold text-slate-800">{st.nama_user}</h4>
                            <span className={`text-[8.5px] font-black uppercase px-2 py-0.5 rounded ${
                              st.role === 'Owner' 
                                ? 'bg-amber-100 text-amber-850' 
                                : st.role === 'Admin'
                                ? 'bg-blue-50 text-blue-600 border border-blue-100'
                                : 'bg-slate-100 text-slate-600 border border-slate-200'
                            }`}>
                              {st.role}
                            </span>
                          </div>
                          <div className="text-[9.5px] text-slate-400 font-mono mt-0.5 flex gap-2 font-semibold">
                            <span>PIN Akses: <code className="bg-slate-100 text-slate-700 px-1 font-bold rounded">{st.pin_akses}</code></span>
                            <span>•</span>
                            <span>Outlet ID: {st.outlet_id === 1 ? 'Pusat' : st.outlet_id === 2 ? 'Pajaiyang' : 'Pettarani'}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 text-right">
                        <div>
                          <p className="text-[10px] text-slate-405 font-bold uppercase">Akumulasi Payroll</p>
                          <p className="text-xs font-extrabold text-blue-600">{formatRupiah(st.total)}</p>
                        </div>

                        {!isOwner ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteStaff(st.id)}
                            className="p-2 text-slate-400 hover:text-red-500 rounded hover:bg-red-50 transition cursor-pointer"
                            title="Hapus Akun Staf"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        ) : (
                          <span className="opacity-50 text-[9.5px] text-amber-500 font-bold px-2 py-1">🔒 OWNER</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* --- TAB 3: MENU & PACKAGE CREATION --- */}
        {subTab === 'menu' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left side: Add New Menu Form */}
            <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 shadow-xs h-fit">
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-orange-500" />
                Tambah Menu Baru (Owner Only)
              </h3>
              <p className="text-[10.5px] text-slate-500 mb-4 font-semibold leading-relaxed">
                Wajib mengisi harga outlet reguler maupun harga Gojek & Grab untuk kalkulasi otomatis omzet pelaporan harian. 
                <strong className="text-orange-600 block mt-1">✓ Tips: Tulis nama menu diawali "Paket..." atau set Category ke "Paketan" agar otomatis mendapat bonus Rp 1.000 (Kasir Payroll)!</strong>
              </p>

              <form onSubmit={handleAddProductSubmit} className="space-y-3.5 font-sans">
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Nama Menu Pizza / Minuman / Paket</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Pizza Pepperoni Large, Choco Almond, Paket Kenyang Pizza"
                    value={newProdName}
                    onChange={(e) => setNewProdName(e.target.value)}
                    className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-orange-550 font-bold text-slate-800"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3.5">
                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Kategori Menu</label>
                    <select
                      value={newProdCategory}
                      onChange={(e) => setNewProdCategory(e.target.value)}
                      className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg cursor-pointer focus:outline-hidden focus:ring-1 focus:ring-orange-550 font-bold text-slate-800"
                    >
                      <option value="Makanan">Makanan (Pizza)</option>
                      <option value="Minuman">Minuman (Aneka Cup)</option>
                      <option value="Paketan">Paketan (Flat Rp 1.000 Bonus Staf)</option>
                    </select>
                  </div>
                </div>

                {/* Split Prices row */}
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[9.5px] font-black uppercase text-slate-400 mb-1">Harga Outlet</label>
                    <input
                      type="number"
                      required
                      min={100}
                      placeholder="25000"
                      value={newProdHargaReg || ''}
                      onChange={(e) => setNewProdHargaReg(Math.max(0, Number(e.target.value)))}
                      className="w-full p-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden font-mono font-bold text-orange-650"
                    />
                  </div>
                  <div>
                    <label className="block text-[9.5px] font-black uppercase text-slate-400 mb-1">Harga Gojek</label>
                    <input
                      type="number"
                      required
                      min={100}
                      placeholder="32000"
                      value={newProdHargaGojek || ''}
                      onChange={(e) => setNewProdHargaGojek(Math.max(0, Number(e.target.value)))}
                      className="w-full p-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden font-mono font-bold text-green-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[9.5px] font-black uppercase text-slate-400 mb-1">Harga Grab</label>
                    <input
                      type="number"
                      required
                      min={100}
                      placeholder="32000"
                      value={newProdHargaGrab || ''}
                      onChange={(e) => setNewProdHargaGrab(Math.max(0, Number(e.target.value)))}
                      className="w-full p-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden font-mono font-bold text-emerald-600"
                    />
                  </div>
                </div>

                {/* Channel Availability Box selectors */}
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 space-y-2">
                  <label className="block text-[9px] font-black text-slate-400 uppercase tracking-wider">Ketersediaan Saluran Menu</label>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                    <label className="flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newProdTersediaReg}
                        onChange={(e) => setNewProdTersediaReg(e.target.checked)}
                        className="accent-orange-500 cursor-pointer w-3.5 h-3.5 rounded"
                      />
                      <span>Toko Outlet</span>
                    </label>
                    <label className="flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newProdTersediaGojek}
                        onChange={(e) => setNewProdTersediaGojek(e.target.checked)}
                        className="accent-green-600 cursor-pointer w-3.5 h-3.5 rounded"
                      />
                      <span>Gojek Food</span>
                    </label>
                    <label className="flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newProdTersediaGrab}
                        onChange={(e) => setNewProdTersediaGrab(e.target.checked)}
                        className="accent-emerald-600 cursor-pointer w-3.5 h-3.5 rounded"
                      />
                      <span>Grab Food</span>
                    </label>
                  </div>
                </div>

                {prodError && (
                  <p className="text-[10.5px] text-red-500 font-bold bg-red-50 p-2 rounded border border-red-100">
                    ⚠️ {prodError}
                  </p>
                )}

                {prodSuccess && (
                  <p className="text-[10.5px] text-green-700 font-bold bg-green-50 p-2 rounded border border-green-100 flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5 text-green-600" />
                    {prodSuccess}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-black rounded-lg text-xs transition shadow-sm cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  TAMBAHKAN MENU BARU
                </button>
              </form>
            </div>

            {/* Right side: Catalog List */}
            <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
              <h3 className="text-xs font-black text-slate-400 tracking-widest uppercase mb-3 flex justify-between items-center">
                <span>Daftar Menu Makanan, Minuman, & Paket ({products.length})</span>
                <span className="text-[8.5px] bg-orange-50 text-orange-700 px-2.5 py-1 rounded-lg border border-orange-200 text-right font-bold">Owner Controlled</span>
              </h3>

              <div className="space-y-2 max-h-[440px] overflow-y-auto pr-1">
                {products.map(p => {
                  const isPaket = p.category?.toLowerCase().includes('paket') || p.nama_produk.toLowerCase().includes('paket');
                  return (
                    <div 
                      key={p.id} 
                      className="flex items-center justify-between p-3 bg-slate-50 hover:bg-slate-100/50 rounded-lg border border-slate-200 transition font-sans"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-bold text-slate-800">{p.nama_produk}</h4>
                          <span className={`text-[8.5px] font-black px-1.5 py-0.5 rounded-md uppercase ${
                            isPaket ? 'bg-amber-100 text-amber-700 border border-amber-205' : 'bg-slate-200/60 text-slate-600'
                          }`}>
                            {p.category}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 font-medium font-mono flex flex-wrap gap-x-2 gap-y-1">
                          <span>Stok: Tidak Terbatas</span>
                          <span>•</span>
                          <span>Reguler: <strong className="text-orange-600 font-bold">{formatRupiah(p.harga_reguler)}</strong> {p.tersedia_reguler !== false ? '✅' : '❌'}</span>
                          <span>•</span>
                          <span>Gojek: <strong className="text-green-600 font-bold">{formatRupiah(p.harga_gojek ?? p.harga_reguler)}</strong> {p.tersedia_gojek !== false ? '✅' : '❌'}</span>
                          <span>•</span>
                          <span>Grab: <strong className="text-emerald-600 font-bold">{formatRupiah(p.harga_grab ?? p.harga_reguler)}</strong> {p.tersedia_grab !== false ? '✅' : '❌'}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {isPaket && (
                          <span className="text-[8.5px] font-black bg-orange-55/75 text-orange-600 px-2 py-1 rounded-lg border border-orange-100 inline-flex items-center gap-1">
                            <Plus className="w-2.5 h-2.5 text-orange-500" /> Rp 1K CASHIER BONUS
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p.id)}
                          className="p-1.5 text-slate-400 hover:text-red-650 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

      </div>

    </div>
  );
}
