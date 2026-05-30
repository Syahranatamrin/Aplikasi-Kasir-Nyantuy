/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  Order, OrderItem, Product, User, Outlet, OrderStatus, 
  OrderChannel, PaymentMethod, OrderType 
} from '../types';
import { 
  Clipboard, Search, Truck, Filter, CheckCircle2, XCircle, 
  Edit3, Trash2, ArrowRight, UserCheck, Eye, AlertCircle, ShoppingBag, Plus, Minus
} from 'lucide-react';
import { formatRupiah, formatDate } from '../utils';
import PinApprovalModal from './PinApprovalModal';
import { motion, AnimatePresence } from 'motion/react';

interface OrderManagerProps {
  orders: Order[];
  orderItems: OrderItem[];
  products: Product[];
  users: User[];
  currentUser: User;
  outlets: Outlet[];
  onUpdateOrderStatus: (
    orderId: number, 
    newStatus: OrderStatus, 
    alasanCancel?: string, 
    authorisedByUserId?: number
  ) => void;
  onEditOrder: (
    updatedOrder: Order, 
    updatedItems: OrderItem[], 
    authorisedByUserId?: number, 
    actionReason?: string
  ) => void;
}

export default function OrderManager({
  orders,
  orderItems,
  products,
  users,
  currentUser,
  outlets,
  onUpdateOrderStatus,
  onEditOrder,
}: OrderManagerProps) {
  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('Semua');
  const [channelFilter, setChannelFilter] = useState<string>('Semua');
  const [searchInvoice, setSearchInvoice] = useState('');

  // Selected Order for viewing detail receipt
  const [activeDetailOrder, setActiveDetailOrder] = useState<Order | null>(null);

  // Security pin approval flows
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<{
    type: 'CANCEL' | 'EDIT_SAVE';
    orderId: number;
    title: string;
    // temporary values for edit save approval style
    tempOrder?: Order;
    tempItems?: OrderItem[];
  } | null>(null);

  // Edit Order Modal States
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [editingCart, setEditingCart] = useState<{ id: number; product: Product; qty: number }[]>([]);
  const [editDeliveryFee, setEditDeliveryFee] = useState(0);
  const [editChannel, setEditChannel] = useState<OrderChannel>('Offline');
  const [editPayment, setEditPayment] = useState<PaymentMethod>('Cash');
  const [editType, setEditType] = useState<OrderType>('Ambil Sendiri');

  const isPaymentSwitch = useMemo(() => {
    if (!editingOrder) return false;
    const originalPayment = editingOrder.metode_pembayaran;
    return (
      (originalPayment === 'QRIS' && editPayment === 'Cash') ||
      (originalPayment === 'Cash' && editPayment === 'QRIS')
    );
  }, [editingOrder, editPayment]);

  // Cancel order direct state modal
  const [cancellingOrderId, setCancellingOrderId] = useState<number | null>(null);

  // Filtered orders list
  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      const matchStatus = statusFilter === 'Semua' || o.status === statusFilter;
      const matchChannel = channelFilter === 'Semua' || o.channel === channelFilter;
      const matchInvoice = o.nomor_invoice.toLowerCase().includes(searchInvoice.toLowerCase()) || 
                           (o.customer_id && o.customer_id.includes(searchInvoice));
      return matchStatus && matchChannel && matchInvoice;
    }).sort((a, b) => b.id - a.id); // Show latest
  }, [orders, statusFilter, channelFilter, searchInvoice]);

  // Check roles: Kasir is RESTRICTED (cannot cancel or edit)
  const isCurrentlyRestricted = currentUser.role === 'Kasir';

  // Trigger Cancel Order Click
  const handleCancelClick = (order: Order) => {
    if (isCurrentlyRestricted) {
      setPendingAction({
        type: 'CANCEL',
        orderId: order.id,
        title: `Membatalkan Pesanan ${order.nomor_invoice}`
      });
      setIsPinModalOpen(true);
    } else {
      setCancellingOrderId(order.id);
    }
  };

  // Submit cancel order for SPV/Admin directly (no Kasir restriction prompt needed)
  const handleDirectCancelSubmit = (e: React.FormEvent, orderId: number) => {
    e.preventDefault();
    const reasonForm = (e.currentTarget.elements.namedItem('cancel-reason-form') as HTMLTextAreaElement).value;
    if (!reasonForm.trim()) {
      alert('Alasan pembatalan wajib diisi!');
      return;
    }

    onUpdateOrderStatus(orderId, 'Cancel', reasonForm, currentUser.id);
    setCancellingOrderId(null);
  };

  // Trigger Edit Order Click (Pre-loads matching order quantities)
  const handleEditClick = (order: Order) => {
    // Populate editing states
    const itemsOfOrder = orderItems.filter(item => item.order_id === order.id);
    const populatedCart = itemsOfOrder.map(item => {
      const p = products.find(prod => prod.id === item.product_id)!;
      return {
        id: item.id,
        product: p,
        qty: item.qty
      };
    });

    setEditingOrder(order);
    setEditingCart(populatedCart);
    setEditDeliveryFee(order.ongkir);
    setEditChannel(order.channel);
    setEditPayment(order.metode_pembayaran);
    setEditType(order.order_type);
  };

  // Save edits clicking callback
  const handleSaveEditClick = () => {
    if (!editingOrder) return;
    if (editingCart.length === 0) {
      alert('Keranjang belanja edit tidak boleh kosong!');
      return;
    }

    // Recalculate prices
    const subtotal = editingCart.reduce((sum, item) => {
      let price = item.product.harga_reguler;
      if (editChannel === 'Gojek') {
        price = item.product.harga_gojek ?? item.product.harga_reguler;
      } else if (editChannel === 'Grab') {
        price = item.product.harga_grab ?? item.product.harga_reguler;
      }
      return sum + (price * item.qty);
    }, 0);

    const total = subtotal + editDeliveryFee;

    const modifiedOrder: Order = {
      ...editingOrder,
      channel: editChannel,
      metode_pembayaran: editPayment,
      order_type: editType,
      ongkir: editDeliveryFee,
      total_harga_produk: subtotal,
      total_bayar: total,
      updated_at: new Date().toISOString()
    };

    const modifiedItems: OrderItem[] = editingCart.map(item => {
      let price = item.product.harga_reguler;
      if (editChannel === 'Gojek') {
        price = item.product.harga_gojek ?? item.product.harga_reguler;
      } else if (editChannel === 'Grab') {
        price = item.product.harga_grab ?? item.product.harga_reguler;
      }
      return {
        id: item.id,
        order_id: editingOrder.id,
        product_id: item.product.id,
        qty: item.qty,
        harga_saat_beli: price
      };
    });

    if (isCurrentlyRestricted) {
      // Kasir requires PIN code authorization
      setPendingAction({
        type: 'EDIT_SAVE',
        orderId: editingOrder.id,
        title: isPaymentSwitch
          ? `Otorisasi SPV Kasir: Ubah Metode Bayar (${editingOrder.metode_pembayaran} ➔ ${editPayment})`
          : `Mengubah Rincian Pesanan ${editingOrder.nomor_invoice}`,
        tempOrder: modifiedOrder,
        tempItems: modifiedItems
      });
      setIsPinModalOpen(true);
    } else {
      // Admin/SPV directly saves
      const reason = prompt('Masukkan alasan pengeditan struk ini (Wajib):');
      if (!reason || !reason.trim()) {
        alert('Pengeditan dibatalkan: Alasan wajib dimasukkan!');
        return;
      }
      onEditOrder(modifiedOrder, modifiedItems, currentUser.id, reason);
      setEditingOrder(null);
    }
  };

  // Secure PIN Approval verification success callback
  const handlePinApprovedCallback = (approver: User, reason: string) => {
    if (!pendingAction) return;

    if (pendingAction.type === 'CANCEL') {
      onUpdateOrderStatus(pendingAction.orderId, 'Cancel', reason, approver.id);
    } else if (pendingAction.type === 'EDIT_SAVE' && pendingAction.tempOrder && pendingAction.tempItems) {
      onEditOrder(pendingAction.tempOrder, pendingAction.tempItems, approver.id, reason);
      setEditingOrder(null);
    }

    setPendingAction(null);
    setIsPinModalOpen(false);
  };

  // Simple quick state updates (Pending -> Diproses -> Selesai)
  const handleTransitionStatus = (orderId: number, currentStatus: OrderStatus) => {
    let next: OrderStatus = 'Diproses';
    if (currentStatus === 'Pending') next = 'Diproses';
    else if (currentStatus === 'Diproses') next = 'Selesai';
    else return;

    onUpdateOrderStatus(orderId, next, undefined, currentUser.id);
  };

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'Pending':
        return <span className="bg-amber-100 text-amber-700 font-bold text-[9.5px] px-2 py-0.5 rounded uppercase tracking-wider">PENDING ACC</span>;
      case 'Diproses':
        return <span className="bg-indigo-100 text-indigo-700 font-bold text-[9.5px] px-2 py-0.5 rounded uppercase tracking-wider">DIPROSES BARISTA</span>;
      case 'Selesai':
        return <span className="bg-emerald-100 text-emerald-700 font-extrabold text-[9.5px] px-2 py-0.5 rounded uppercase tracking-wider">SELESAI</span>;
      case 'Cancel':
        return <span className="bg-rose-100 text-rose-700 font-bold text-[9.5px] px-2 py-0.5 rounded uppercase tracking-wider">CANCELLED VOID</span>;
    }
  };

  const getChannelBadge = (ch: OrderChannel) => {
    switch (ch) {
      case 'Offline':
        return <span className="bg-amber-50 text-orange-600 font-extrabold text-[10px] px-2 py-1 rounded">🏪 OUTLET</span>;
      case 'Online':
        return <span className="bg-orange-50 text-orange-600 font-extrabold text-[10px] px-2 py-1 rounded">📱 ONLINE</span>;
      case 'Gojek':
        return <span className="bg-green-50 text-green-600 font-extrabold text-[10px] px-2 py-1 rounded">🛵 GOJEK</span>;
      case 'Grab':
        return <span className="bg-emerald-50 text-emerald-600 font-extrabold text-[10px] px-2 py-1 rounded">🟢 GRAB</span>;
    }
  };

  return (
    <div className="space-y-4">
      
      {/* Filtering Control Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        
        <div className="flex gap-2 bg-slate-100 p-1 border border-slate-200 rounded-lg w-full md:w-auto overflow-x-auto scrollbar-none">
          {['Semua', 'Pending', 'Diproses', 'Selesai', 'Cancel'].map(st => {
            const isSel = statusFilter === st;
            return (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`text-[11px] font-black px-3 py-1.5 rounded-md transition cursor-pointer shrink-0 ${
                  isSel ? 'bg-amber-500 text-white shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {st === 'Semua' ? 'Semua Status' : st.toUpperCase()}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto items-center">
          {/* Channel dropdown filter */}
          <div className="flex bg-slate-100 p-1 border border-slate-200 rounded-lg w-full sm:w-auto overflow-x-auto scrollbar-none">
            {['Semua', 'Offline', 'Online', 'Gojek', 'Grab'].map(cp => (
              <button
                key={cp}
                onClick={() => setChannelFilter(cp)}
                className={`text-[10.5px] font-black px-2.5 py-1.5 rounded-md transition cursor-pointer shrink-0 ${
                  channelFilter === cp ? 'bg-amber-500 text-white shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {cp === 'Semua' ? '📺 Semua Channel' : cp.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-56 shrink-0">
            <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
            <input
              id="order-search-invoice"
              type="text"
              placeholder="Invoice atau No. WA..."
              value={searchInvoice}
              onChange={(e) => setSearchInvoice(e.target.value)}
              className="w-full text-xs pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden"
            />
          </div>
        </div>
      </div>

      {/* Orders Table Layout */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] border-b border-slate-200">
              <tr>
                <th className="p-4">Invoice</th>
                <th className="p-4">Waktu Order</th>
                <th className="p-4">Staf Input</th>
                <th className="p-4">Pelanggan</th>
                <th className="p-4">Saluran</th>
                <th className="p-4">Total Bayar</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-center">Aksi / Kontrol</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-neutral-400">
                    <Clipboard className="w-10 h-10 mx-auto stroke-1 mb-2" />
                    Belum ada order yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filteredOrders.map(order => {
                  const itemsInThisOrder = orderItems.filter(it => it.order_id === order.id);
                  const staffUser = users.find(u => u.id === order.staff_id);
                  const outletMatch = outlets.find(cl => cl.id === order.outlet_id);
                  
                  return (
                    <tr key={order.id} className="hover:bg-neutral-50/50 transition">
                      <td className="p-4 font-mono font-bold text-neutral-800">
                        {order.nomor_invoice}
                        <span className="block text-[9px] font-medium text-neutral-400 mt-0.5">{outletMatch?.nama_outlet.split(' ')[0]}</span>
                      </td>
                      <td className="p-4 text-neutral-500 whitespace-nowrap">
                        {formatDate(order.created_at)}
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1.5 font-bold text-neutral-800">
                          <span className="text-[11px] bg-sky-50 text-sky-700 px-1.5 py-0.5 rounded">
                            {staffUser?.nama_user || 'Staf'}
                          </span>
                        </div>
                      </td>
                      <td className="p-4 text-neutral-700 max-w-[150px]">
                        {order.customer_id ? (
                          <div>
                            <span className="font-extrabold block truncate">Member WA</span>
                            <span className="text-[10px] text-neutral-500 font-mono block mt-0.5">{order.customer_id}</span>
                          </div>
                        ) : (
                          <span className="text-neutral-400 text-[11px]">Umum (Anonim)</span>
                        )}
                        {order.is_repeat_order && (
                          <span className="inline-block text-[8px] bg-orange-500 text-white font-bold px-1 rounded mt-0.5 uppercase tracking-wide">
                            REPEAT BUYER
                          </span>
                        )}
                      </td>
                      <td className="p-4">
                        {getChannelBadge(order.channel)}
                        <span className="block text-[9px] text-neutral-400 mt-1 uppercase font-semibold">{order.order_type === 'Ambil Sendiri' ? 'Takeaway' : order.order_type}</span>
                      </td>
                      <td className="p-4 font-extrabold text-neutral-900 whitespace-nowrap">
                        {formatRupiah(order.total_bayar)}
                        <span className="block text-[9px] font-medium text-neutral-400 mt-0.5">Metode: {order.metode_pembayaran}</span>
                      </td>
                      <td className="p-4">
                        {getStatusBadge(order.status)}
                      </td>
                      <td className="p-4">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Viewer receipt */}
                          <button
                            title="Lihat Detail Resi"
                            onClick={() => setActiveDetailOrder(order)}
                            className="p-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-600 rounded-lg cursor-pointer transition flex items-center justify-center"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Quick transitions Pending -> Diproses -> Selesai */}
                          {order.status !== 'Selesai' && order.status !== 'Cancel' && (
                            <button
                              id={`btn-trans-${order.id}`}
                              onClick={() => handleTransitionStatus(order.id, order.status)}
                              className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-500 text-orange-600 hover:text-white border border-amber-100 text-[10.5px] font-bold rounded-lg cursor-pointer transition flex items-center gap-1"
                            >
                              <span>{order.status === 'Pending' ? 'Proses Barista' : 'Selesaikan'}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Only show edit/cancel if order is not completed/cancelled */}
                          {order.status !== 'Selesai' && order.status !== 'Cancel' && (
                            <>
                              <button
                                id={`btn-edit-${order.id}`}
                                title={isCurrentlyRestricted ? "Butuh Otorisasi SPV/Admin" : "Edit Pesanan"}
                                onClick={() => handleEditClick(order)}
                                className={`p-1.5 border rounded-lg cursor-pointer transition flex items-center justify-center ${
                                  isCurrentlyRestricted 
                                    ? 'border-neutral-200 hover:bg-amber-50 text-amber-600' 
                                    : 'border-neutral-200 hover:bg-neutral-50 text-neutral-600'
                                }`}
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>

                              <button
                                id={`btn-cancel-${order.id}`}
                                title={isCurrentlyRestricted ? "Butuh Otorisasi SPV/Admin" : "Batalkan Pesanan"}
                                onClick={() => handleCancelClick(order)}
                                className="p-1.5 border border-red-200 hover:bg-red-50 text-red-600 rounded-lg cursor-pointer transition flex items-center justify-center"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* FULL BILL VIEW DETAIL MODAL */}
      <AnimatePresence>
        {activeDetailOrder && (
          <div className="fixed inset-0 bg-neutral-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl max-w-md w-full border p-6 text-neutral-800 space-y-4 shadow-2xl relative"
            >
              <div className="flex justify-between items-start border-b border-neutral-100 pb-3">
                <div>
                  <h3 className="font-extrabold text-sm text-neutral-800">Detail Invoice {activeDetailOrder.nomor_invoice}</h3>
                  <p className="text-[10px] text-neutral-500 font-mono mt-0.5">Dibuat: {new Date(activeDetailOrder.created_at).toLocaleString('id-ID')}</p>
                </div>
                <button
                  onClick={() => setActiveDetailOrder(null)}
                  className="p-1 rounded-full text-neutral-400 hover:text-neutral-600 cursor-pointer"
                >
                  TUTUP x
                </button>
              </div>

              {/* Status block info */}
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/60 flex justify-between items-center text-xs">
                <div>
                  <span className="block text-[8.5px] uppercase font-black text-slate-400">Status Alur</span>
                  <div className="mt-1">{getStatusBadge(activeDetailOrder.status)}</div>
                </div>
                <div>
                  <span className="block text-[8.5px] uppercase font-black text-slate-400 text-right">Penyalur</span>
                  <span className="block font-bold text-slate-700 text-right uppercase mt-1 text-[11px]">{activeDetailOrder.channel} ({activeDetailOrder.order_type === 'Ambil Sendiri' ? 'Takeaway' : activeDetailOrder.order_type})</span>
                </div>
              </div>

              {/* Cancel reason if cancellation happened */}
              {activeDetailOrder.status === 'Cancel' && (
                <div className="p-3 bg-red-50 text-red-700 rounded-lg text-[11px] border border-red-100">
                  <div className="flex gap-1.5 items-start">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <div>
                      <p className="font-extrabold uppercase text-[9px] tracking-wider text-red-800">Void Audit Memo</p>
                      <p className="mt-1 font-semibold italic">"{activeDetailOrder.alasan_cancel || 'Tidak dicantumkan'}"</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Items mapping for specific transaction */}
              <div className="space-y-1.5 text-[10.5px] font-mono border-t border-dashed border-slate-200 pt-3">
                <div className="grid grid-cols-12 font-bold mb-1 border-b pb-1 border-slate-200">
                  <span className="col-span-8">Menu</span>
                  <span className="col-span-1 text-center">Qty</span>
                  <span className="col-span-3 text-right">Harga</span>
                </div>
                {orderItems.filter(it => it.order_id === activeDetailOrder.id).map(item => {
                  const prod = products.find(p => p.id === item.product_id);
                  return (
                    <div key={item.id} className="grid grid-cols-12">
                      <span className="col-span-8 truncate font-medium">{prod?.nama_produk || 'Beverage'}</span>
                      <span className="col-span-1 text-center font-bold">x{item.qty}</span>
                      <span className="col-span-3 text-right">{formatRupiah(item.harga_saat_beli * item.qty)}</span>
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-dashed border-slate-200 pt-3 text-[11px] font-mono space-y-1.5">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal:</span>
                  <span>{formatRupiah(activeDetailOrder.total_harga_produk)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Ongkos Kirim:</span>
                  <span>{formatRupiah(activeDetailOrder.ongkir)}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-800 text-xs border-t border-slate-200 pt-1.5">
                  <span>Total Bayar:</span>
                  <span className="text-orange-600">{formatRupiah(activeDetailOrder.total_bayar)}</span>
                </div>
              </div>

              <button
                onClick={() => setActiveDetailOrder(null)}
                className="w-full bg-slate-900 text-white rounded-md py-2 text-xs font-bold hover:bg-slate-800 transition cursor-pointer"
              >
                Tutup Detail
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DIRECT CANCELLATION DIALOG FOR PRIVILEGED USERS (SPV & ADMIN) */}
      <AnimatePresence>
        {cancellingOrderId !== null && (
          <div className="fixed inset-0 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-xl max-w-sm w-full p-5 border border-slate-200 shadow-xl relative"
            >
              <h3 className="font-bold text-sm text-slate-800 mb-2">Batalkan Transaksi</h3>
              <p className="text-[11px] text-slate-500 mb-4 leading-relaxed font-semibold">
                Anda login sebagai <strong>{currentUser.nama_user} ({currentUser.role})</strong>. Silakan isi alasan pembatalan order (Memo Log Audit):
              </p>

              <form onSubmit={(e) => handleDirectCancelSubmit(e, cancellingOrderId)} className="space-y-4">
                <textarea
                  name="cancel-reason-form"
                  required
                  rows={3}
                  placeholder="Memo alasan pembatalan (misal: Pembeli berubah pikiran, Salah ketik menu)"
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:outline-hidden"
                />

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCancellingOrderId(null)}
                    className="flex-1 py-2 border border-slate-300 rounded-md text-xs text-slate-600 hover:bg-slate-50 font-bold"
                  >
                    Tutup
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white rounded-md text-xs font-bold shadow-sm shadow-red-200"
                  >
                    Ya, Batalkan (Cancel)
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* COMPREHENSIVE EDIT CART MODAL */}
      <AnimatePresence>
        {editingOrder && (
          <div className="fixed inset-0 bg-neutral-900/65 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-xl max-w-lg w-full p-6 border border-slate-200 shadow-xl relative flex flex-col gap-4 max-h-[85vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center border-b border-slate-200 pb-2.5">
                <div>
                  <h3 className="font-bold text-sm text-slate-800">Edit Rincian Pesanan {editingOrder.nomor_invoice}</h3>
                  <span className="text-[9.5px] font-bold bg-amber-50 text-amber-700 px-2 py-0.5 rounded mt-1 inline-block uppercase border border-amber-200">
                    Otorisasi Diperlukan
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingOrder(null)}
                  className="p-1 rounded-full text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Editing channel controls */}
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[9px] font-black uppercase text-slate-400 mb-1">Saluran</label>
                  <select
                    value={editChannel}
                    onChange={(e) => setEditChannel(e.target.value as any)}
                    className="w-full text-xs p-2 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
                  >
                    <option value="Offline">Offline</option>
                    <option value="Online">Online</option>
                    <option value="Gojek">Gojek</option>
                    <option value="Grab">Grab</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[9px] font-black uppercase text-slate-400 mb-1">Pengantaran</label>
                  <select
                    value={editType}
                    onChange={(e) => setEditType(e.target.value as any)}
                    className="w-full text-xs p-2 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
                  >
                    <option value="Ambil Sendiri">Takeaway (Ambil Sendiri)</option>
                    <option value="Kirim">Kirim</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[9px] font-black uppercase text-slate-400 mb-1">Pembayaran</label>
                  <select
                    value={editPayment}
                    onChange={(e) => setEditPayment(e.target.value as any)}
                    className="w-full text-xs p-2 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
                  >
                    <option value="Cash">Cash</option>
                    <option value="QRIS">QRIS</option>
                    <option value="E-Wallet Ojol">E-Wallet Ojol</option>
                  </select>
                </div>
              </div>

              {isPaymentSwitch && (
                <div className="text-[10px] text-amber-700 bg-amber-50 p-2.5 rounded-lg border border-amber-200 font-semibold animate-pulse flex items-center gap-1.5 leading-normal">
                  <span>⚠️</span>
                  <span><strong>Peringatan Kebijakan POS:</strong> Perubahan metode pembayaran dari atau ke QRIS terdeteksi! Tindakan ini membutuhkan supervisor (SPV Kasir) untuk mengisikan PIN otorisasi.</span>
                </div>
              )}

              {/* Delivery Fee edit */}
              <div>
                <label className="block text-[9px] font-black uppercase text-slate-400 mb-1">Manual Ongkos Kirim (IDR)</label>
                <input
                  type="number"
                  value={editDeliveryFee}
                  onChange={(e) => setEditDeliveryFee(Math.max(0, Number(e.target.value)))}
                  className="w-full p-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden"
                />
              </div>

              {/* Items quantities lists */}
              <div className="space-y-2">
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Sesuaikan Kuantitas Menu:</label>
                <div className="space-y-1.5 max-h-[200px] overflow-y-auto pr-1">
                  {editingCart.map((item, index) => {
                    let price = item.product.harga_reguler;
                    if (editChannel === 'Gojek') {
                      price = item.product.harga_gojek ?? item.product.harga_reguler;
                    } else if (editChannel === 'Grab') {
                      price = item.product.harga_grab ?? item.product.harga_reguler;
                    }
                    
                    return (
                      <div key={item.id} className="flex items-center justify-between p-2 hover:bg-slate-50 rounded-lg border border-slate-200">
                        <div className="truncate max-w-[150px]">
                          <p className="text-xs font-bold text-slate-800">{item.product.nama_produk}</p>
                          <p className="text-[10px] text-slate-500 font-mono">{formatRupiah(price)}</p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const newCart = [...editingCart];
                              if (newCart[index].qty > 1) {
                                newCart[index].qty -= 1;
                                setEditingCart(newCart);
                              }
                            }}
                            className="p-1 hover:bg-slate-100 rounded text-slate-500 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-5 text-center text-xs font-bold text-slate-700">{item.qty}</span>
                          <button
                            type="button"
                            onClick={() => {
                              const newCart = [...editingCart];
                              newCart[index].qty += 1;
                              setEditingCart(newCart);
                            }}
                            className="p-1 hover:bg-slate-100 rounded text-slate-500 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>

                          <span className="ml-3 text-xs text-slate-700 font-bold min-w-[70px] text-right">
                            {formatRupiah(price * item.qty)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Submit Edits */}
              <div className="flex gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingOrder(null)}
                  className="flex-1 py-2 rounded-md text-slate-500 font-bold border border-slate-200 hover:bg-slate-50 text-xs cursor-pointer"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  onClick={handleSaveEditClick}
                  className="flex-1 py-2 bg-orange-500 hover:bg-orange-600 text-white font-black rounded-lg text-xs transition shadow-sm cursor-pointer"
                >
                  Simpan Perubahan
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CENTRAL PIN OVERLAY CAPTURING SPV / ADMIN PASSKEY */}
      <PinApprovalModal
        isOpen={isPinModalOpen}
        onClose={() => {
          setIsPinModalOpen(false);
          setPendingAction(null);
        }}
        actionName={pendingAction?.title || 'Modifikasi Tertunda'}
        users={users}
        onApproved={handlePinApprovedCallback}
      />

    </div>
  );
}
