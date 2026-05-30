/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Outlet, User, Customer, Product, Order, OrderItem, Bonus, AuditLog, OrderStatus
} from './types';
import { 
  DEFAULT_OUTLETS, DEFAULT_USERS, DEFAULT_PRODUCTS, 
  DEFAULT_CUSTOMERS, DEFAULT_ORDERS, DEFAULT_ORDER_ITEMS, 
  DEFAULT_BONUSES, DEFAULT_AUDIT_LOGS 
} from './data';
import { formatRupiah, formatDate } from './utils';
import UserSwitch from './components/UserSwitch';
import POSScreen from './components/POSScreen';
import OrderManager from './components/OrderManager';
import DashboardBossJay from './components/DashboardBossJay';
import ClosingKasir from './components/ClosingKasir';
import nyantuyLogo from './assets/images/nyantuy_logo_1780166549484.png';
import { 
  Store, ClipboardList, TrendingUp, Award, Laptop, 
  ShieldAlert, Lock, PiggyBank, RefreshCw, KeyRound, Sparkles, Coins
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  // --- STATE INIT & LOCAL STORAGE PERSISTENCE ---
  const [outlets] = useState<Outlet[]>(DEFAULT_OUTLETS);
  const [users, setUsers] = useState<User[]>(() => {
    const local = localStorage.getItem('pos_users');
    return local ? JSON.parse(local) : DEFAULT_USERS;
  });
  
  const [products, setProducts] = useState<Product[]>(() => {
    const local = localStorage.getItem('pos_products');
    return local ? JSON.parse(local) : DEFAULT_PRODUCTS;
  });

  const [customers, setCustomers] = useState<Customer[]>(() => {
    const local = localStorage.getItem('pos_customers');
    return local ? JSON.parse(local) : DEFAULT_CUSTOMERS;
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    const local = localStorage.getItem('pos_orders');
    return local ? JSON.parse(local) : DEFAULT_ORDERS;
  });

  const [orderItems, setOrderItems] = useState<OrderItem[]>(() => {
    const local = localStorage.getItem('pos_order_items');
    return local ? JSON.parse(local) : DEFAULT_ORDER_ITEMS;
  });

  const [bonuses, setBonuses] = useState<Bonus[]>(() => {
    const local = localStorage.getItem('pos_bonuses');
    return local ? JSON.parse(local) : DEFAULT_BONUSES;
  });

  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() => {
    const local = localStorage.getItem('pos_audit_logs');
    return local ? JSON.parse(local) : DEFAULT_AUDIT_LOGS;
  });

  // Current session staff member (Starts with Kasir Staff ID 4 for clear testing)
  const [currentUser, setCurrentUser] = useState<User>(() => {
    const localSess = localStorage.getItem('pos_current_session_user');
    return localSess ? JSON.parse(localSess) : DEFAULT_USERS[3]; // Default to Kasir Staff (Restricted)
  });

  // Active Screen Tab
  const [activeTab, setActiveTab] = useState<'pos' | 'orders' | 'closing' | 'dashboard' | 'admin-bonus'>('pos');

  // --- SAVE STATES ON MUTATIONS ---
  useEffect(() => {
    localStorage.setItem('pos_users', JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem('pos_products', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem('pos_customers', JSON.stringify(customers));
  }, [customers]);

  useEffect(() => {
    localStorage.setItem('pos_orders', JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem('pos_order_items', JSON.stringify(orderItems));
  }, [orderItems]);

  useEffect(() => {
    localStorage.setItem('pos_bonuses', JSON.stringify(bonuses));
  }, [bonuses]);

  useEffect(() => {
    localStorage.setItem('pos_audit_logs', JSON.stringify(auditLogs));
  }, [auditLogs]);

  useEffect(() => {
    localStorage.setItem('pos_current_session_user', JSON.stringify(currentUser));
  }, [currentUser]);


  // --- APP DATABASE ENGINE HANDLERS ---

  // 1. ADD ORDER (Creates an order, updates inventory, adds CRM points, generates 1% starting commission bonus)
  const handleAddOrder = (
    newOrder: Order, 
    newItems: OrderItem[], 
    linkedCustomer?: Customer,
    pointsReward: number = 0
  ) => {
    // Add Points to customer if linked
    if (linkedCustomer) {
      const exists = customers.some(c => c.id === linkedCustomer.id);
      if (exists) {
        setCustomers(prev => prev.map(c => {
          if (c.id === linkedCustomer.id) {
            // Upgrade membership automatically based on accumulation
            const finalPoin = c.total_poin + pointsReward;
            let finalLvl = c.level_membership;
            if (finalPoin >= 400) finalLvl = 'VIP';
            else if (finalPoin >= 200) finalLvl = 'Gold';
            
            return {
              ...c,
              total_poin: finalPoin,
              level_membership: finalLvl
            };
          }
          return c;
        }));
      } else {
        // Register customer inline
        setCustomers(prev => [...prev, linkedCustomer]);
      }
    }

    // Menu stock is unlimited, so no physical stock deduction is required.

    // Generate 1% Admin/SPV/Kasir Bonus log + Rp 1.000 flat per "Paket" sold (Starts as pending)
    const bonusPct = 0.01;
    const standardBonus = Math.round(newOrder.total_harga_produk * bonusPct);
    const packageBonus = newItems.reduce((acc, item) => {
      const matchProd = products.find(p => p.id === item.product_id);
      const isPaket = matchProd && (
        matchProd.category?.toLowerCase().includes('paket') || 
        matchProd.nama_produk.toLowerCase().includes('paket')
      );
      return acc + (isPaket ? item.qty * 1000 : 0);
    }, 0);
    const bonusVal = standardBonus + packageBonus;
    const nextBonusId = bonuses.length > 0 ? Math.max(...bonuses.map(b => b.id)) + 1 : 1;
    
    // Add bonus
    const newBonus: Bonus = {
      id: nextBonusId,
      staff_id: currentUser.id,
      order_id: newOrder.id,
      nominal_bonus: bonusVal,
      status_bonus: 'Pending',
      created_at: new Date().toISOString()
    };

    setBonuses(prev => [...prev, newBonus]);

    // Save order & items
    setOrders(prev => [...prev, newOrder]);
    setOrderItems(prev => [...prev, ...newItems]);
  };

  // 2. UPDATE ORDER STATUS FLOW (Changes status: Pending -> Diproses -> Selesai / Cancel)
  const handleUpdateOrderStatus = (
    orderId: number, 
    newStatus: OrderStatus, 
    alasanCancel?: string, 
    authorisedByUserId?: number
  ) => {
    // Audit log if it was Cancelled
    if (newStatus === 'Cancel') {
      const logId = auditLogs.length > 0 ? Math.max(...auditLogs.map(l => l.id)) + 1 : 1;
      const newLog: AuditLog = {
        id: logId,
        order_id: orderId,
        user_id: authorisedByUserId || currentUser.id,
        aksi: 'CANCEL_ORDER',
        alasan: alasanCancel || 'Pembatalan transaksi oleh staf.',
        waktu: new Date().toISOString()
      };
      setAuditLogs(prev => [...prev, newLog]);

      // Remove bonus or set to 0
      setBonuses(prev => prev.filter(b => b.order_id !== orderId));
    }

    // If Selesai, trigger commissions to CAIR
    if (newStatus === 'Selesai') {
      setBonuses(prev => prev.map(b => {
        if (b.order_id === orderId) {
          return {
            ...b,
            status_bonus: 'Cair'
          };
        }
        return b;
      }));
    }

    setOrders(prev => prev.map(o => {
      if (o.id === orderId) {
        return {
          ...o,
          status: newStatus,
          alasan_cancel: alasanCancel,
          updated_at: new Date().toISOString()
        };
      }
      return o;
    }));
  };

  // 3. EDIT ORDER DETAILS (Replaces existing products basket with new quantities, updates totals & bonuses)
  const handleEditOrder = (
    updatedOrder: Order, 
    updatedItems: OrderItem[], 
    authorisedByUserId?: number,
    actionReason?: string
  ) => {
    // Record audit edit
    const logId = auditLogs.length > 0 ? Math.max(...auditLogs.map(l => l.id)) + 1 : 1;
    const newLog: AuditLog = {
      id: logId,
      order_id: updatedOrder.id,
      user_id: authorisedByUserId || currentUser.id,
      aksi: 'EDIT_ORDER',
      alasan: actionReason || 'Penyesuaian kuantitas produk.',
      waktu: new Date().toISOString()
    };
    setAuditLogs(prev => [...prev, newLog]);

    // Recalculate 1% base bonus + Rp 1.000 flat per "Paket" sold
    const standardBonus = Math.round(updatedOrder.total_harga_produk * 0.01);
    const packageBonus = updatedItems.reduce((acc, item) => {
      const matchProd = products.find(p => p.id === item.product_id);
      const isPaket = matchProd && (
        matchProd.category?.toLowerCase().includes('paket') || 
        matchProd.nama_produk.toLowerCase().includes('paket')
      );
      return acc + (isPaket ? item.qty * 1000 : 0);
    }, 0);
    const newBonusVal = standardBonus + packageBonus;
    setBonuses(prev => prev.map(b => {
      if (b.order_id === updatedOrder.id) {
        return {
          ...b,
          nominal_bonus: newBonusVal
        };
      }
      return b;
    }));

    // Update orders lists
    setOrders(prev => prev.map(o => o.id === updatedOrder.id ? updatedOrder : o));

    // Remove old items for this order and slot in updated ones
    setOrderItems(prev => {
      const filtered = prev.filter(it => it.order_id !== updatedOrder.id);
      return [...filtered, ...updatedItems];
    });
  };

  // Reset entire Database back to default seeded values (for easy testing in Sandbox preview)
  const handleResetSeedDatabase = () => {
    if (confirm('Apakah Anda yakin ingin menyetel ulang database pos kembali ke setelan pabrik? Semua pesanan baru akan terhapus.')) {
      localStorage.clear();
      setUsers(DEFAULT_USERS);
      setProducts(DEFAULT_PRODUCTS);
      setCustomers(DEFAULT_CUSTOMERS);
      setOrders(DEFAULT_ORDERS);
      setOrderItems(DEFAULT_ORDER_ITEMS);
      setBonuses(DEFAULT_BONUSES);
      setAuditLogs(DEFAULT_AUDIT_LOGS);
      setCurrentUser(DEFAULT_USERS[3]); // Back to Kasir Staff
      setActiveTab('pos');
      alert('Database berhasil disetel ulang ke kondisi awal demo!');
    }
  };

  // Admin exclusive personal bonus ledger calculation
  const personalBonuses = bonuses.filter(b => b.staff_id === currentUser.id);
  const personalBonusCair = personalBonuses.filter(b => b.status_bonus === 'Cair').reduce((sum, b) => sum + b.nominal_bonus, 0);
  const personalBonusPending = personalBonuses.filter(b => b.status_bonus === 'Pending').reduce((sum, b) => sum + b.nominal_bonus, 0);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased flex flex-col justify-between">
      
      {/* GLOBAL HEAD NAVIGATION BAR */}
      <header className="bg-white border-b border-orange-100 py-4 px-6 sticky top-0 z-40 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row gap-4 items-center justify-between">
          
          <div className="flex items-center gap-3 self-start sm:self-auto">
            <img 
              src={nyantuyLogo} 
              alt="Nyantuy Group Logo" 
              className="h-10 w-auto object-contain rounded-lg" 
              referrerPolicy="no-referrer" 
            />
            <div className="border-l border-slate-200 pl-3">
              <h1 className="text-sm font-black text-slate-800 flex items-center gap-1.5 tracking-tight">
                POS NYANTUY GROUP
                <Sparkles className="w-3.5 h-3.5 text-orange-500 fill-orange-550 animate-pulse" />
              </h1>
              <p className="text-[10px] text-orange-600 font-extrabold uppercase tracking-wider">Multi-Channel Portal</p>
            </div>
          </div>

          {/* Navigation Links with orange-yellow active state */}
          <nav className="flex bg-slate-100 p-1 rounded-lg border border-slate-200 w-full sm:w-auto">
            <button
              id="tab-btn-pos"
              onClick={() => setActiveTab('pos')}
              className={`flex items-center gap-1.5 text-xs font-bold px-4 py-2 rounded-md transition cursor-pointer ${
                activeTab === 'pos' 
                  ? 'bg-amber-500 text-white shadow-xs' 
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Store className="w-4 h-4" />
              KASIR POS
            </button>

            <button
              id="tab-btn-orders"
              onClick={() => setActiveTab('orders')}
              className={`flex items-center gap-1.5 text-xs font-bold px-4 py-2 rounded-md transition cursor-pointer ${
                activeTab === 'orders' 
                  ? 'bg-amber-500 text-white shadow-xs' 
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <ClipboardList className="w-4 h-4" />
              ALUR PESANAN
            </button>

            {/* Closing / Penutupan Tab */}
            <button
              id="tab-btn-closing"
              onClick={() => setActiveTab('closing')}
              className={`flex items-center gap-1.5 text-xs font-bold px-4 py-2 rounded-md transition cursor-pointer ${
                activeTab === 'closing' 
                  ? 'bg-amber-500 text-white shadow-xs' 
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Coins className="w-4 h-4" />
              CLOSING KASIR
            </button>

            {/* Exclusive Tab: OWNER DASHBOARD */}
            <button
              id="tab-btn-dashboard"
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center gap-1.5 text-xs font-bold px-4 py-2 rounded-md transition cursor-pointer relative ${
                activeTab === 'dashboard' 
                  ? 'bg-amber-500 text-white shadow-xs' 
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              DASHBOARD OWNER
              {currentUser.role !== 'Owner' && (
                <Lock className="w-2.5 h-2.5 text-slate-400 absolute top-1 right-2" />
              )}
            </button>

            {/* Exclusive Tab: MY STAFF COMMISSION */}
            {currentUser.role !== 'Owner' && (
              <button
                id="tab-btn-admin-bonus"
                onClick={() => setActiveTab('admin-bonus')}
                className={`flex items-center gap-1.5 text-xs font-bold px-4 py-2 rounded-md transition cursor-pointer ${
                  activeTab === 'admin-bonus' 
                    ? 'bg-amber-500 text-white shadow-xs' 
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <Award className="w-4 h-4" />
                BONUS SAYA
              </button>
            )}
          </nav>

          {/* Secure user switch panel */}
          <div className="flex items-center gap-2">
            <UserSwitch 
              users={users} 
              currentUser={currentUser} 
              onUserChange={(usr) => {
                setCurrentUser(usr);
                // Dynamically route visual tabs based on authorization logic
                if (usr.role === 'Owner') {
                  setActiveTab('dashboard');
                } else {
                  setActiveTab('pos');
                }
              }} 
            />
          </div>

        </div>
      </header>

      {/* DETAILED ACTIVE COMPONENT VIEWS BODY */}
      <main className="max-w-7xl mx-auto w-full p-4 flex-1">
        
        {/* Helper Banner reminding of active role restrictions */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex sm:flex-row flex-col justify-between items-center text-xs text-slate-700 mb-4 gap-2 shadow-xs">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-xs">🔔</span>
            <p className="font-semibold text-slate-700">
              Sesi login saat ini: <strong className="text-slate-900">{currentUser.nama_user} ({currentUser.role})</strong>. 
              {currentUser.role === 'Kasir' && ' Klik Tombol Edit/Cancel di Alur Pesanan untuk mendemonstrasikan otorisasi keamanan PIN SPV/Admin!'}
              {currentUser.role === 'Admin' && ' Akun Anda memiliki otorisasi penuh untuk edit & cancel serta akses tab Bonus Saya.'}
              {currentUser.role === 'Owner' && ' Anda memiliki akses penuh keuangan di Dashboard POS NYANTUY GROUP.'}
            </p>
          </div>
          <button
            onClick={handleResetSeedDatabase}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 text-[10.5px] text-slate-600 border border-slate-200 rounded-lg font-bold cursor-pointer transition shadow-xs"
          >
            <RefreshCw className="w-3 h-3 text-slate-400" />
            Reset Database Demo
          </button>
        </div>

        {/* SWAP SCREENS FOR DEMO VISUALS */}
        <div className="h-full">
          {activeTab === 'pos' && (
            <POSScreen
              products={products}
              customers={customers}
              outlets={outlets}
              currentUser={currentUser}
              orders={orders}
              onAddOrder={handleAddOrder}
            />
          )}

          {activeTab === 'orders' && (
            <OrderManager
              orders={orders}
              orderItems={orderItems}
              products={products}
              users={users}
              currentUser={currentUser}
              outlets={outlets}
              onUpdateOrderStatus={handleUpdateOrderStatus}
              onEditOrder={handleEditOrder}
            />
          )}

          {activeTab === 'closing' && (
            <ClosingKasir
              orders={orders}
              currentUser={currentUser}
              users={users}
              outlets={outlets}
            />
          )}

          {activeTab === 'dashboard' && (
            /* OWNER DASHBOARD ACCESS CONTROL */
            currentUser.role === 'Owner' ? (
              <DashboardBossJay
                orders={orders}
                orderItems={orderItems}
                products={products}
                setProducts={setProducts}
                users={users}
                setUsers={setUsers}
                customers={customers}
                auditLogs={auditLogs}
                bonuses={bonuses}
              />
            ) : (
              /* Beautiful permission locked screen */
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-xl border border-slate-200 p-12 text-center max-w-sm mx-auto shadow-sm my-16 space-y-4"
              >
                <div className="w-16 h-16 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto border border-red-100">
                  <ShieldAlert className="w-8 h-8 animate-pulse" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-slate-800">Akses Terkunci: Butuh Akun Owner</h3>
                  <p className="text-[11px] text-slate-500 mt-2 leading-relaxed font-semibold">
                    Hanya <strong>Boss Jay (Owner)</strong> yang berhak melihat ringkasan omzet, pencatatan uang fisik, piutang ojol, dan diagram rahasia.
                  </p>
                </div>

                <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 text-left space-y-1 text-[10.5px]">
                  <p className="font-black text-slate-400 text-[9px] uppercase tracking-wider">Langkah Demonstrasi:</p>
                  <p className="font-semibold text-slate-700">1. Klik panel <strong>Pindah Akun Staf Cepat</strong> di kanan atas.</p>
                  <p className="font-semibold text-slate-700">2. Pilih akun <strong>Boss Jay</strong>.</p>
                  <p className="font-semibold text-slate-700">3. Masukkan PIN keamanan: <code className="bg-slate-200 px-1 font-mono font-bold rounded">123456</code>.</p>
                </div>

                <div className="pt-2">
                  <p className="text-[10px] text-slate-400 font-medium">PIN Akun Lain: Nana Admin (<code className="font-mono">111111</code>) • Budi SPV (<code className="font-mono">222222</code>)</p>
                </div>
              </motion.div>
            )
          )}

          {activeTab === 'admin-bonus' && currentUser.role !== 'Owner' && (
            /* EXCLUSIVE STAFF PERSONAL BONUS LEDGER */
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row justify-between items-center gap-4">
                <div className="text-left space-y-1">
                  <span className="text-[9.5px] font-black uppercase text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                    Laporan Payroll Personal
                  </span>
                  <h3 className="text-lg font-extrabold text-neutral-800">Bonus & Komisi {currentUser.nama_user}</h3>
                  <p className="text-[10.5px] text-neutral-500 max-w-lg leading-relaxed">
                    Sistem POS memberikan komisi bonus 1% otomatis untuk admin/staf yang menginput pesanan (id staf terdaftar) + bonus flat Rp 1.000 per cup menu paketan/paket. Komisi cair apabila pesanan berstatus sukses 'Selesai'.
                  </p>
                </div>

                <div className="flex gap-4">
                  <div className="p-4 bg-amber-50 rounded-lg border border-amber-200 text-center min-w-[130px] shadow-xs">
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Pending (Belum Cair)</p>
                    <p className="text-sm font-extrabold text-amber-600 mt-1">{formatRupiah(personalBonusPending)}</p>
                  </div>
                  <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200 text-center min-w-[130px] shadow-xs">
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Sudah Cair (Selesai)</p>
                    <p className="text-sm font-extrabold text-emerald-600 mt-1">{formatRupiah(personalBonusCair)}</p>
                  </div>
                </div>
              </div>

              {/* Personal list mapping */}
              <div className="bg-white rounded-xl border border-slate-255 p-5 shadow-sm">
                <h3 className="text-xs font-black text-neutral-400 uppercase tracking-wider mb-3">Histori Transaksi Inputan {currentUser.nama_user}</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-neutral-50 font-bold uppercase text-[9px] text-neutral-500">
                      <tr>
                        <th className="p-3">Waktu Input</th>
                        <th className="p-3">ID Invoice</th>
                        <th className="p-3">Total Belanja Minuman</th>
                        <th className="p-3">Nominal Komisi (1%)</th>
                        <th className="p-3">Status Komisi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {personalBonuses.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-8 text-center text-neutral-400 font-semibold">
                            Belum ada transaksi terhubung atas nama {currentUser.nama_user}.
                          </td>
                        </tr>
                      ) : (
                        personalBonuses.map(bn => {
                          const matchingOrder = orders.find(o => o.id === bn.order_id);
                          return (
                            <tr key={bn.id} className="hover:bg-neutral-50/50 transition">
                              <td className="p-3 text-neutral-500">{formatDate(bn.created_at)}</td>
                              <td className="p-3 font-mono font-bold text-neutral-800">
                                {matchingOrder?.nomor_invoice || 'INV-UNKNOWN'}
                              </td>
                              <td className="p-3 font-bold">
                                {formatRupiah(matchingOrder?.total_harga_produk || 0)}
                              </td>
                              <td className="p-3 font-extrabold text-blue-600">
                                {formatRupiah(bn.nominal_bonus)}
                              </td>
                              <td className="p-3">
                                {bn.status_bonus === 'Cair' ? (
                                  <span className="bg-emerald-100 text-emerald-700 font-extrabold px-1.5 py-0.5 rounded">CAIR (SUKSES)</span>
                                ) : (
                                  <span className="bg-amber-100 text-amber-700 font-bold px-1.5 py-0.5 rounded">PENDING WORKFLOW</span>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}

        </div>

      </main>

      {/* FOOTER */}
      <footer className="bg-white border-t border-neutral-100 text-[10.5px] p-4 text-center text-neutral-400 mt-8">
        <p className="font-medium">
          Aplikasi Kasir Terintegrasi v1.2.0 • Sesuai Spesifikasi Workflow Keamanan & CRM Pajaiyang
        </p>
      </footer>

    </div>
  );
}
