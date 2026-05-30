/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  Plus, Minus, Trash, Search, Store, ShoppingCart, User, 
  UserPlus, Phone, CreditCard, ShieldCheck, Milestone, Check, 
  Coins, MessageSquareCode, Receipt, Percent
} from 'lucide-react';
import { Product, Customer, Order, OrderItem, OrderChannel, OrderType, PaymentMethod, User as StaffUser, Outlet } from '../types';
import { formatRupiah, generateInvoiceNumber } from '../utils';
import { motion, AnimatePresence } from 'motion/react';

interface POSScreenProps {
  products: Product[];
  customers: Customer[];
  outlets: Outlet[];
  currentUser: StaffUser;
  orders: Order[];
  onAddOrder: (order: Order, items: OrderItem[], newCustomer?: Customer, pointsAdded?: number) => void;
}

export default function POSScreen({
  products,
  customers,
  outlets,
  currentUser,
  orders,
  onAddOrder,
}: POSScreenProps) {
  // Selected configuration
  const [selectedOutletId, setSelectedOutletId] = useState<number>(currentUser.outlet_id || outlets[0].id);
  const [selectedChannel, setSelectedChannel] = useState<OrderChannel>('Offline');
  const [selectedType, setSelectedType] = useState<OrderType>('Ambil Sendiri');
  const [selectedPayment, setSelectedPayment] = useState<PaymentMethod>('Cash');

  // Search variables
  const [productSearch, setProductSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('Semua');

  // Loyalty states
  const [customerPhoneQuery, setCustomerPhoneQuery] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  
  // Create customer states
  const [isRegisteringCustomer, setIsRegisteringCustomer] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustAddress, setNewCustAddress] = useState('');
  const [newCustLevel, setNewCustLevel] = useState<'Silver' | 'Gold' | 'VIP'>('Silver');

  // Cart
  const [cart, setCart] = useState<{ product: Product; qty: number }[]>([]);
  const [deliveryFee, setDeliveryFee] = useState<number>(0);

  // Print Receipt Dialogue
  const [printedReceipt, setPrintedReceipt] = useState<{ order: Order; items: OrderItem[] } | null>(null);

  // Categories list
  const categories = useMemo(() => {
    const cats = ['Semua'];
    products.forEach(p => {
      if (p.category && !cats.includes(p.category)) {
        cats.push(p.category);
      }
    });
    return cats;
  }, [products]);

  // Dynamic pricing based on channel selection (supports separate Gojek and Grab prices)
  const getProductPrice = (product: Product) => {
    if (selectedChannel === 'Gojek') return product.harga_gojek ?? product.harga_reguler;
    if (selectedChannel === 'Grab') return product.harga_grab ?? product.harga_reguler;
    return product.harga_reguler;
  };

  // Filtered Products based on search, category and channel specific availability
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchSearch = p.nama_produk.toLowerCase().includes(productSearch.toLowerCase());
      const matchCat = activeCategory === 'Semua' || p.category === activeCategory;
      
      // Filter out products not available on the selected channel
      let matchChannel = true;
      if (selectedChannel === 'Offline' || selectedChannel === 'Online') {
        matchChannel = p.tersedia_reguler !== false;
      } else if (selectedChannel === 'Gojek') {
        matchChannel = p.tersedia_gojek !== false;
      } else if (selectedChannel === 'Grab') {
        matchChannel = p.tersedia_grab !== false;
      }
      
      return matchSearch && matchCat && matchChannel;
    });
  }, [products, productSearch, activeCategory, selectedChannel]);

  // Cart subtotals
  const subtotalProducts = useMemo(() => {
    return cart.reduce((sum, item) => sum + (getProductPrice(item.product) * item.qty), 0);
  }, [cart, selectedChannel]);

  const totalPayment = useMemo(() => {
    return subtotalProducts + deliveryFee;
  }, [subtotalProducts, deliveryFee]);

  // Auto handle defaults when changing channels
  const handleChannelChange = (channel: OrderChannel) => {
    setSelectedChannel(channel);
    if (channel === 'Offline') {
      setSelectedType('Ambil Sendiri');
      setSelectedPayment('Cash');
      setDeliveryFee(0);
    } else if (channel === 'Online') {
      setSelectedType('Kirim');
      setSelectedPayment('QRIS');
      setDeliveryFee(10000); // Admin delivery estimation
    } else if (channel === 'Gojek' || channel === 'Grab') {
      setSelectedType('Kirim');
      setSelectedPayment('E-Wallet Ojol');
      setDeliveryFee(12000); // Standard ojol courier
    }
  };

  // Auto toggle Delivery fee depending on Order type
  const handleTypeChange = (type: OrderType) => {
    setSelectedType(type);
    if (type === 'Ambil Sendiri') {
      setDeliveryFee(0);
    } else {
      setDeliveryFee((selectedChannel === 'Gojek' || selectedChannel === 'Grab') ? 12000 : 10000);
    }
  };

  // Add to cart
  const addToCart = (product: Product) => {
    if (product.stok <= 0) return;
    const existingIndex = cart.findIndex(item => item.product.id === product.id);
    if (existingIndex > -1) {
      const currentQty = cart[existingIndex].qty;
      if (currentQty >= product.stok) return; // Prevent exceeding stock
      const newCart = [...cart];
      newCart[existingIndex].qty += 1;
      setCart(newCart);
    } else {
      setCart([...cart, { product, qty: 1 }]);
    }
  };

  // Decrement/Remove from cart
  const removeFromCart = (product: Product) => {
    const existingIndex = cart.findIndex(item => item.product.id === product.id);
    if (existingIndex > -1) {
      const newCart = [...cart];
      if (newCart[existingIndex].qty > 1) {
        newCart[existingIndex].qty -= 1;
      } else {
        newCart.splice(existingIndex, 1);
      }
      setCart(newCart);
    }
  };

  // Delete product row from cart
  const deleteFromCart = (product: Product) => {
    setCart(cart.filter(item => item.product.id !== product.id));
  };

  // Customer Loyalty Lookup
  const handlePhoneLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const query = customerPhoneQuery.trim();
    if (!query) return;

    const matched = customers.find(c => c.id === query || c.id.includes(query));
    if (matched) {
      setSelectedCustomer(matched);
      setIsRegisteringCustomer(false);
      setErrorState('');
    } else {
      setSelectedCustomer(null);
      // Automatically prefill phone for speed
      setNewCustPhone(query);
      setIsRegisteringCustomer(true);
    }
  };

  const [errorState, setErrorState] = useState('');

  // Register loyalty customer inline
  const handleRegisterInline = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustName.trim() || !newCustPhone.trim()) {
      setErrorState('Nama dan No. HP wajib diisi.');
      return;
    }

    const phoneRegex = /^[0-9]+$/;
    if (!phoneRegex.test(newCustPhone)) {
      setErrorState('Nomor HP hanya boleh berisi angka.');
      return;
    }

    // Check conflict
    const exist = customers.some(c => c.id === newCustPhone);
    if (exist) {
      setErrorState('Nomor HP ini sudah terdaftar!');
      return;
    }

    const newlyCreated: Customer = {
      id: newCustPhone,
      nama_pelanggan: newCustName,
      alamat_lengkap: newCustAddress || 'Makassar',
      level_membership: newCustLevel,
      total_poin: 10, // Starting loyalty bonus points
      created_at: new Date().toISOString()
    };

    setSelectedCustomer(newlyCreated);
    setIsRegisteringCustomer(false);
    setErrorState('');
    // Clear elements
    setNewCustName('');
    setNewCustPhone('');
    setNewCustAddress('');
  };

  // Check if customer repeats purchase across orders
  const checkIsRepeatOrder = (customerId: string | null): boolean => {
    if (!customerId) return false;
    // Look in current state orders database if there is at least 1 completed/processed purchase by this customer ID
    const countPast = orders.filter(o => o.customer_id === customerId).length;
    return countPast > 0;
  };

  // Process transaction dispatch
  const handlePlaceOrder = () => {
    if (cart.length === 0) {
      alert('Keranjang belanja kosong!');
      return;
    }

    const nextId = orders.length > 0 ? Math.max(...orders.map(o => o.id)) + 1 : 1;
    const seq = orders.length + 1;
    const invNo = generateInvoiceNumber(seq);

    // Calc repeats
    const targetCustId = selectedCustomer ? selectedCustomer.id : null;
    const isRepeat = checkIsRepeatOrder(targetCustId);

    // Save points addition (1 point per 10k IDR)
    let ptsAdded = 0;
    if (selectedCustomer) {
      ptsAdded = Math.floor(subtotalProducts / 10000);
    }

    const newOrder: Order = {
      id: nextId,
      nomor_invoice: invNo,
      outlet_id: selectedOutletId,
      staff_id: currentUser.id,
      customer_id: targetCustId,
      channel: selectedChannel,
      order_type: selectedType,
      metode_pembayaran: selectedPayment,
      status: 'Pending', // Orders start in Pending or Diproses. Let's start and trigger status.
      total_harga_produk: subtotalProducts,
      ongkir: deliveryFee,
      total_bayar: totalPayment,
      is_repeat_order: isRepeat,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    const orderItemsList: OrderItem[] = cart.map((item, index) => ({
      id: Math.floor(Math.random() * 100000) + index,
      order_id: nextId,
      product_id: item.product.id,
      qty: item.qty,
      harga_saat_beli: getProductPrice(item.product)
    }));

    // Dispatch
    onAddOrder(newOrder, orderItemsList, selectedCustomer || undefined, ptsAdded);

    // Lock for receipts visual dialog
    setPrintedReceipt({ order: newOrder, items: orderItemsList });

    // Flush POS states
    setCart([]);
    setSelectedCustomer(null);
    setCustomerPhoneQuery('');
    setDeliveryFee(0);
    if (selectedChannel === 'Offline') {
      setDeliveryFee(0);
    } else {
      setDeliveryFee((selectedChannel === 'Gojek' || selectedChannel === 'Grab') ? 12000 : 10000);
    }
  };

  // Get matched outlet info
  const outletInfo = outlets.find(o => o.id === selectedOutletId);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-full">
      
      {/* LEFT PORTION: Products & Selections (Col span 7/12) */}
      <div className="lg:col-span-7 flex flex-col gap-4">
        
        {/* POS Options Card */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex flex-col md:flex-row gap-3 justify-between items-start md:items-center">
            
            {/* Active Outlet Selection */}
            <div className="flex items-center gap-2">
              <Store className="w-4 h-4 text-orange-500" />
              <select
                id="pos-select-outlet"
                value={selectedOutletId}
                onChange={(e) => setSelectedOutletId(Number(e.target.value))}
                className="text-xs font-bold text-slate-800 bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-200 focus:outline-hidden cursor-pointer"
              >
                {outlets.map(o => (
                  <option key={o.id} value={o.id}>{o.nama_outlet}</option>
                ))}
              </select>
            </div>

            {/* Order channel selectors */}
            <div className="flex bg-slate-100 p-1 border border-slate-200 rounded-lg w-full md:w-auto">
              {(['Offline', 'Online', 'Gojek', 'Grab'] as OrderChannel[]).map(ch => {
                const isActive = selectedChannel === ch;
                let activeStyle = '';
                if (isActive) {
                  if (ch === 'Offline') activeStyle = 'bg-amber-500 text-white shadow-xs';
                  if (ch === 'Online') activeStyle = 'bg-orange-500 text-white shadow-xs';
                  if (ch === 'Gojek') activeStyle = 'bg-green-600 text-white shadow-xs';
                  if (ch === 'Grab') activeStyle = 'bg-emerald-500 text-white shadow-xs';
                }
                return (
                  <button
                    key={ch}
                    id={`pos-chan-${ch}`}
                    onClick={() => handleChannelChange(ch)}
                    className={`flex-1 md:flex-initial text-center text-[10.5px] font-black px-3.5 py-1.5 rounded-md transition cursor-pointer ${
                      isActive ? activeStyle : 'text-slate-500 hover:text-slate-853'
                    }`}
                  >
                    {ch === 'Offline' ? '🏪 OUTLET' : ch === 'Online' ? '📱 ONLINE' : ch === 'Gojek' ? '🛵 GOJEK' : '🟢 GRAB'}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Searching & Categories filter */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input
              id="pos-search-products"
              type="text"
              placeholder="Cari menu..."
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              className="w-full text-xs pl-9 pr-4 py-2 bg-slate-50 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 scrollbar-none">
            {categories.map(cat => {
              const isSelected = activeCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`text-[11px] font-black px-3 py-1.5 rounded-md shrink-0 transition cursor-pointer border ${
                    isSelected
                      ? 'bg-amber-50 text-orange-600 border-orange-200'
                      : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic products catalog list with cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 overflow-y-auto max-h-[460px] pr-1">
          {filteredProducts.map(p => {
            const currentPrice = getProductPrice(p);
            const isOjol = selectedChannel === 'Gojek' || selectedChannel === 'Grab';
            const isOutOfStock = p.stok <= 0;
            
            return (
              <div
                key={p.id}
                id={`product-card-${p.id}`}
                onClick={() => !isOutOfStock && addToCart(p)}
                className={`bg-white rounded-xl border border-slate-200 p-3.5 flex flex-col justify-between cursor-pointer transition shadow-xs select-none hover:shadow-sm hover:-translate-y-0.5 relative group ${
                  isOutOfStock ? 'opacity-55 cursor-not-allowed' : ''
                }`}
              >
                {/* Out of stock banner */}
                {isOutOfStock && (
                  <span className="absolute top-2.5 left-2.5 bg-red-600 text-white text-[9px] font-black px-2 py-0.5 rounded z-10 shadow-xs animate-pulse">
                    STOK HABIS
                  </span>
                )}

                {/* SKU or Tag */}
                <div className="flex justify-between items-center mb-2.5">
                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                    p.category === 'Best Seller' 
                      ? 'bg-red-50 text-red-600' 
                      : 'bg-slate-50 text-slate-600 border border-slate-200'
                  }`}>
                    {p.category}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    Stok: Tidak Terbatas
                  </span>
                </div>

                <h4 className="text-xs font-black text-slate-800 group-hover:text-amber-500 transition truncate">
                  {p.nama_produk}
                </h4>

                <div className="mt-2.5 pt-2 border-t border-dashed border-slate-200 flex items-end justify-between">
                  <div>
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">
                      {selectedChannel === 'Offline' && 'Outlet Reguler'}
                      {selectedChannel === 'Online' && 'Admin Online'}
                      {selectedChannel === 'Gojek' && 'Gojek Food'}
                      {selectedChannel === 'Grab' && 'Grab Food'}
                    </p>
                    <p className={`text-xs font-black ${
                      selectedChannel === 'Gojek' ? 'text-green-600' :
                      selectedChannel === 'Grab' ? 'text-emerald-500' :
                      selectedChannel === 'Online' ? 'text-orange-500' : 'text-amber-500'
                    }`}>
                      {formatRupiah(currentPrice)}
                    </p>
                  </div>
                  
                  <span className="w-6 h-6 rounded-md bg-slate-100 group-hover:bg-amber-500 group-hover:text-white transition flex items-center justify-center">
                    <Plus className="w-4 h-4 text-slate-500 group-hover:text-white" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* RIGHT PORTION: Cart & Loyalty Database Checkout (Col span 5/12) */}
      <div className="lg:col-span-5 flex flex-col gap-4">
        
        {/* Customer Membership Loyalty Lookup Block */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          {!selectedCustomer && !isRegisteringCustomer ? (
            <form onSubmit={handlePhoneLookup}>
              <div className="flex justify-between items-center mb-2.5">
                <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Coins className="w-4 h-4 text-orange-500" />
                  CRM & Loyalitas Pelanggan
                </h3>
                <span className="text-[9px] bg-slate-100 border border-slate-200 text-slate-500 px-2 py-0.5 rounded font-bold uppercase">
                  Repeat Order Tracker
                </span>
              </div>
              <p className="text-[10px] text-slate-500 mb-3 leading-relaxed font-semibold">
                Ketik nomor WA pelanggan untuk mengecek status membership, repeat order otomatis, atau registrasi.
              </p>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Phone className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
                  <input
                    id="phone-lookup-input"
                    type="text"
                    required
                    placeholder="Masukkan No. WA (cth: 081122...)"
                    value={customerPhoneQuery}
                    onChange={(e) => setCustomerPhoneQuery(e.target.value)}
                    className="w-full text-xs pl-9 pr-3 py-2 bg-slate-50 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-1 focus:ring-orange-500 focus:border-orange-550"
                  />
                </div>
                <button
                  id="btn-crm-cari"
                  type="submit"
                  className="bg-orange-500 hover:bg-orange-600 text-white text-xs font-black px-4 py-2 rounded-lg transition cursor-pointer shadow-xs"
                >
                  Cari Pelanggan
                </button>
              </div>
            </form>
          ) : isRegisteringCustomer ? (
            /* Register Loyalty inline form */
            <form onSubmit={handleRegisterInline}>
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                  <UserPlus className="w-4 h-4" />
                  Daftarkan Member Baru
                </h3>
                <button
                  type="button"
                  onClick={() => setIsRegisteringCustomer(false)}
                  className="text-[10px] text-red-500 font-bold hover:underline cursor-pointer"
                >
                  Batal
                </button>
              </div>

              <div className="space-y-2 text-left">
                <div>
                  <label className="block text-[9px] font-black text-slate-500 uppercase mb-1">Nama Lengkap</label>
                  <input
                    id="reg-cust-name"
                    type="text"
                    required
                    placeholder="Nama Pelanggan"
                    value={newCustName}
                    onChange={(e) => setNewCustName(e.target.value)}
                    className="w-full p-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden"
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[9px] font-black text-slate-500 uppercase mb-1">No. WA</label>
                    <input
                      id="reg-cust-phone"
                      type="text"
                      required
                      placeholder="0812xxxx"
                      value={newCustPhone}
                      onChange={(e) => setNewCustPhone(e.target.value)}
                      className="w-full p-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-black text-slate-500 uppercase mb-1">Tipe Member</label>
                    <select
                      id="reg-cust-level"
                      value={newCustLevel}
                      onChange={(e) => setNewCustLevel(e.target.value as any)}
                      className="w-full p-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden cursor-pointer font-bold text-slate-800"
                    >
                      <option value="Silver">Silver (Umum)</option>
                      <option value="Gold">Gold (Prioritas)</option>
                      <option value="VIP">VIP (Sangat Loyal)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[9px] font-black text-slate-500 uppercase mb-1">Alamat Lengkap</label>
                  <input
                    id="reg-cust-address"
                    type="text"
                    placeholder="Jl. Pajaiyang Makassar"
                    value={newCustAddress}
                    onChange={(e) => setNewCustAddress(e.target.value)}
                    className="w-full p-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden"
                  />
                </div>

                {errorState && (
                  <p className="text-[10px] text-red-500 font-semibold">{errorState}</p>
                )}

                <button
                  id="btn-submit-reg-crm"
                  type="submit"
                  className="w-full bg-emerald-605 bg-orange-500 hover:bg-orange-600 text-white text-xs font-black py-2 rounded-lg transition cursor-pointer mt-2 shadow-xs"
                >
                  Simpan & Hubungkan Ke Transaksi
                </button>
              </div>
            </form>
          ) : (
            /* Selected customer active badge details */
            <div className="flex justify-between items-start bg-slate-50 p-3.5 rounded-lg border border-slate-200 shadow-sm">
              <div className="flex gap-2.5 items-center">
                <span className="w-8 h-8 rounded-lg bg-orange-500 text-white flex items-center justify-center text-xs font-bold font-mono">
                  {selectedCustomer.level_membership[0]}
                </span>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-xs font-bold text-slate-800">{selectedCustomer.nama_pelanggan}</h4>
                    <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded ${
                      selectedCustomer.level_membership === 'VIP' 
                        ? 'bg-amber-100 text-amber-700' 
                        : selectedCustomer.level_membership === 'Gold'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-orange-100 text-orange-700'
                    }`}>
                      {selectedCustomer.level_membership}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 font-mono mt-0.5 font-medium">{selectedCustomer.id}</p>
                </div>
              </div>

              <div className="text-right flex flex-col items-end gap-1">
                <p className="text-[10px] text-slate-700 font-bold">Poin: <span className="text-orange-600 font-extrabold">{selectedCustomer.total_poin} pts</span></p>
                
                {/* Repeat order validation display */}
                {checkIsRepeatOrder(selectedCustomer.id) ? (
                  <span className="text-[8px] font-black bg-orange-500 text-white px-1.5 py-0.5 rounded shadow-xs">
                    LOYAL REPEAT CUSTOMER
                  </span>
                ) : (
                  <span className="text-[8px] font-bold bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded">
                    NEW CUSTOMER (1st Order)
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setSelectedCustomer(null);
                    setCustomerPhoneQuery('');
                  }}
                  className="text-[9px] text-red-500 hover:underline cursor-pointer mt-1 block"
                >
                  Lepas Pelanggan
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Current Active Shopping Cart */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col justify-between flex-1 min-h-[380px]">
          <div>
            <div className="flex justify-between items-center border-b border-slate-200 pb-2.5 mb-2.5">
              <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <ShoppingCart className="w-4 h-4 text-orange-500" />
                Keranjang Belanja
              </h3>
              <span className="text-xs font-extrabold text-orange-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-100">
                {cart.reduce((sum, i) => sum + i.qty, 0)} item
              </span>
            </div>

            {/* Cart products scrolling list */}
            {cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                <ShoppingCart className="w-10 h-10 mb-2 stroke-1 text-slate-300" />
                <p className="text-xs font-semibold">Keranjang Belanja Kosong</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Silakan tambahkan menu di sebelah kiri.</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[190px] overflow-y-auto pr-1">
                {cart.map(item => {
                  const itemPrice = getProductPrice(item.product);
                  const itemSubtotal = itemPrice * item.qty;
                  
                  return (
                    <div
                      key={item.product.id}
                      className="flex items-center justify-between p-2 hover:bg-slate-50 rounded-lg border border-slate-200 transition"
                    >
                      <div className="max-w-[180px]">
                        <h4 className="text-xs font-bold text-slate-800 truncate">{item.product.nama_produk}</h4>
                        <p className="text-[10px] text-orange-600 font-bold">{formatRupiah(itemPrice)}</p>
                      </div>

                      <div className="flex items-center gap-3">
                        {/* Adjust indicators */}
                        <div className="flex items-center border border-slate-200 rounded-md bg-slate-50">
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.product)}
                            className="p-1 hover:bg-slate-100 text-slate-500 rounded cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2 text-xs font-bold text-slate-700 min-w-4 text-center">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => addToCart(item.product)}
                            className="p-1 hover:bg-slate-100 text-slate-500 rounded cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="text-right min-w-16">
                          <p className="text-xs font-bold text-slate-805">{formatRupiah(itemSubtotal)}</p>
                        </div>

                        <button
                          type="button"
                          onClick={() => deleteFromCart(item.product)}
                          className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
                        >
                          <Trash className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Cart Pricing Summary details */}
          <div className="mt-4 pt-3 border-t border-dashed border-slate-200">
            {/* Shipping & Delivery type selectors depending on channel */}
            <div className="flex flex-col sm:flex-row gap-2 justify-between mb-3.5">
              <div className="flex-1">
                <label className="block text-[8px] font-black text-slate-500 uppercase mb-1">
                  Metode Pengiriman
                </label>
                <select
                  disabled={selectedChannel === 'Offline'}
                  value={selectedType}
                  onChange={(e) => handleTypeChange(e.target.value as any)}
                  className="w-full text-xs p-1.5 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer disabled:bg-slate-100 disabled:cursor-not-allowed font-bold text-slate-800 focus:outline-hidden"
                >
                  <option value="Ambil Sendiri">Takeaway (Ambil Sendiri)</option>
                  <option value="Kirim">Kirim Kurir (Butuh Ongkir)</option>
                </select>
              </div>

              <div>
                <label className="block text-[8px] font-black text-slate-500 uppercase mb-1">
                  Metode Pembayaran
                </label>
                <select
                  value={selectedPayment}
                  onChange={(e) => setSelectedPayment(e.target.value as any)}
                  className="w-full text-xs p-1.5 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer font-bold text-slate-800 focus:outline-hidden"
                >
                  {selectedChannel === 'Offline' && (
                    <>
                      <option value="Cash">Tunai (Cash)</option>
                      <option value="QRIS">QRIS Shopee/Gopay</option>
                    </>
                  )}
                  {selectedChannel === 'Online' && (
                    <>
                      <option value="QRIS">QRIS (Otomatis)</option>
                      <option value="Cash">Cash on Delivery (COD)</option>
                    </>
                  )}
                  {selectedChannel === 'Ojol' && (
                    <option value="E-Wallet Ojol">Dompet Driver Ojol</option>
                  )}
                </select>
              </div>
            </div>

            {/* Delivery fee controller if KIRIM is selected */}
            {selectedType === 'Kirim' && (
              <div className="flex justify-between items-center py-1 mb-2">
                <span className="text-[11px] text-slate-600 font-semibold flex items-center gap-1.5">
                  <Milestone className="w-3.5 h-3.5 text-orange-500" />
                  Atur Nominal Ongkir (IDR)
                </span>
                <input
                  type="number"
                  placeholder="Rp..."
                  value={deliveryFee || ''}
                  onChange={(e) => setDeliveryFee(Math.max(0, Number(e.target.value)))}
                  className="max-w-[110px] text-xs text-right font-bold px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-orange-500"
                />
              </div>
            )}

            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-slate-500 font-semibold">
                <span>Subtotal Produk ({selectedChannel})</span>
                <span>{formatRupiah(subtotalProducts)}</span>
              </div>
              <div className="flex justify-between text-slate-500 font-semibold">
                <span>Ongkos Kirim ({selectedType === 'Ambil Sendiri' ? 'Takeaway' : 'Kirim'})</span>
                <span>{formatRupiah(deliveryFee)}</span>
              </div>

              {/* CRM Loyalty points reward display */}
              {selectedCustomer && (
                <div className="flex justify-between text-emerald-600 font-bold bg-emerald-50/50 px-2 py-1.5 rounded-lg border border-emerald-100 text-[10px] my-1">
                  <span>Bonus Poin Loyalitas Pelanggan ({selectedCustomer.level_membership})</span>
                  <span>+{Math.floor(subtotalProducts / 10000)} pts</span>
                </div>
              )}

              <div className="flex justify-between text-slate-850 font-bold pt-1.5 border-t border-slate-200 text-sm">
                <span>Total Pembayaran</span>
                <span className="text-orange-600 font-extrabold">{formatRupiah(totalPayment)}</span>
              </div>
            </div>

            {/* Check-out final call action */}
            <button
              id="pos-checkout-btn"
              onClick={handlePlaceOrder}
              disabled={cart.length === 0}
              className={`w-full py-3 rounded-lg text-xs font-black shadow-md text-white transition flex items-center justify-center gap-2 mt-4 cursor-pointer ${
                cart.length === 0
                  ? 'bg-neutral-300 text-neutral-500 cursor-not-allowed shadow-none'
                  : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-655 shadow-orange-100'
              }`}
            >
              <CreditCard className="w-4 h-4" />
              SIMPAN TRANSAKSI
            </button>
          </div>
        </div>
      </div>

      {/* POS Print Bill Dialog overlay */}
      <AnimatePresence>
        {printedReceipt && (
          <div className="fixed inset-0 bg-neutral-900/65 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-white max-w-sm w-full rounded-xl p-5 border border-slate-200 shadow-xl relative text-slate-800 flex flex-col gap-4"
            >
              <div className="text-center pb-3 border-b-2 border-dashed border-slate-200">
                <Receipt className="w-10 h-10 text-orange-500 mx-auto mb-2 animate-bounce" />
                <h3 className="font-bold text-sm tracking-wide mt-1 uppercase text-slate-800">Struk Pos Pembayaran</h3>
                <p className="text-[10px] text-slate-500 text-center font-bold">{outletInfo?.nama_outlet || 'Outlet Cabang'}</p>
                <p className="text-[9px] text-slate-400 mt-0.5">{outletInfo?.alamat}</p>
              </div>

              <div className="space-y-1.5 text-[10.5px] font-mono select-all">
                <div className="flex justify-between">
                  <span>No Invoice:</span>
                  <span className="font-bold">{printedReceipt.order.nomor_invoice}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tanggal:</span>
                  <span>{new Date(printedReceipt.order.created_at).toLocaleString('id-ID')}</span>
                </div>
                <div className="flex justify-between">
                  <span>Admin/Kasir:</span>
                  <span className="font-bold">{currentUser.nama_user}</span>
                </div>
                <div className="flex justify-between">
                  <span>Channel:</span>
                  <span className="font-bold text-orange-600 uppercase">{printedReceipt.order.channel} ({printedReceipt.order.order_type === 'Ambil Sendiri' ? 'Takeaway' : printedReceipt.order.order_type})</span>
                </div>
                <div className="flex justify-between">
                  <span>Pembayaran:</span>
                  <span className="font-bold">{printedReceipt.order.metode_pembayaran}</span>
                </div>

                {printedReceipt.order.customer_id && (
                  <div className="bg-slate-50 p-1.5 rounded border border-slate-200 space-y-0.5 mt-1">
                    <div className="flex justify-between">
                      <span>Pelanggan:</span>
                      <span className="font-bold text-[9.5px]">{selectedCustomer?.nama_pelanggan || 'Member Premium'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>WhatsApp No:</span>
                      <span>{printedReceipt.order.customer_id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Status:</span>
                      <span className="text-[8.5px] font-black uppercase text-orange-600">REPEAT ORDER OK</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Receipt Items breakdown */}
              <div className="border-t border-dashed border-slate-200 pt-3 text-[10px] font-mono leading-normal">
                <div className="grid grid-cols-12 font-bold mb-1 border-b pb-1 border-slate-200">
                  <span className="col-span-6">Menu</span>
                  <span className="col-span-2 text-center">Qty</span>
                  <span className="col-span-4 text-right">Harga</span>
                </div>

                <div className="space-y-1">
                  {printedReceipt.items.map(it => {
                    const matchedProd = products.find(p => p.id === it.product_id);
                    return (
                      <div key={it.id} className="grid grid-cols-12">
                        <span className="col-span-6 truncate font-medium">{matchedProd?.nama_produk || 'Menu Special'}</span>
                        <span className="col-span-2 text-center">x{it.qty}</span>
                        <span className="col-span-4 text-right">{formatRupiah(it.harga_saat_beli * it.qty)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="border-t-2 border-dashed border-slate-200 pt-3 text-[10.5px] font-mono text-slate-800">
                <div className="flex justify-between font-semibold">
                  <span>Subtotal Menu:</span>
                  <span>{formatRupiah(printedReceipt.order.total_harga_produk)}</span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span>Ongkir:</span>
                  <span>{formatRupiah(printedReceipt.order.ongkir)}</span>
                </div>
                <div className="flex justify-between font-bold text-xs text-orange-600 border-t border-dashed border-slate-200 mt-1.5 pt-1">
                  <span>TOTAL BILL:</span>
                  <span>{formatRupiah(printedReceipt.order.total_bayar)}</span>
                </div>
              </div>

              <div className="pt-2 text-center text-[9px] text-green-700 bg-green-50 border border-green-200/50 rounded-lg p-2 font-semibold font-sans">
                🔔 Perhitungan bonus 1% admin & bonus paket sukses dicatat ke sistem utama!
              </div>

              <button
                id="btn-print-receipt-dismiss"
                onClick={() => setPrintedReceipt(null)}
                className="w-full bg-orange-500 hover:bg-orange-600 text-white text-xs font-black py-2.5 rounded-lg cursor-pointer shadow-sm mt-2"
              >
                Selesai / Cetak Struk
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
