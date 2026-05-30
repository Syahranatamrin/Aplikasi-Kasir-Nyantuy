import { Outlet, User, Customer, Product, Order, OrderItem, Bonus, AuditLog } from './types';

export const DEFAULT_OUTLETS: Outlet[] = [
  { id: 1, nama_outlet: 'Pusat (Urip Sumoharjo)', alamat: 'Jl. Urip Sumoharjo No. 120, Makassar' },
  { id: 2, nama_outlet: 'Pajaiyang Outlet', alamat: 'Jl. Pajaiyang No. 45, Sudiang, Makassar' },
  { id: 3, nama_outlet: 'Pettarani Outlet', alamat: 'Jl. A.P. Pettarani Ruko No. 3, Makassar' }
];

export const DEFAULT_USERS: User[] = [
  { id: 1, nama_user: 'Boss Jay', role: 'Owner', pin_akses: '123456', outlet_id: 1, foto_profil: '👑' },
  { id: 2, nama_user: 'Nana', role: 'Admin', pin_akses: '111111', outlet_id: 2, foto_profil: '👩‍💼' },
  { id: 3, nama_user: 'Budi', role: 'SPV_Kasir', pin_akses: '222222', outlet_id: 3, foto_profil: '👨‍✈️' },
  { id: 4, nama_user: 'Andi Kasir', role: 'Kasir', pin_akses: '333333', outlet_id: 2, foto_profil: '🧑‍💻' },
  { id: 5, nama_user: 'Siti Kasir', role: 'Kasir', pin_akses: '444444', outlet_id: 2, foto_profil: '👩‍💻' }
];

export const DEFAULT_PRODUCTS: Product[] = [
  { id: 1, nama_produk: 'Pizza Meat Lovers (Large)', harga_reguler: 25000, harga_gojek: 32000, harga_grab: 33000, stok: 999999, category: 'Makanan', tersedia_reguler: true, tersedia_gojek: true, tersedia_grab: true },
  { id: 2, nama_produk: 'Pizza Margherita Deluxe', harga_reguler: 22000, harga_gojek: 28000, harga_grab: 29000, stok: 999999, category: 'Makanan', tersedia_reguler: true, tersedia_gojek: true, tersedia_grab: true },
  { id: 3, nama_produk: 'Royal Matcha Latte (Hanya Outlet)', harga_reguler: 24000, harga_gojek: 0, harga_grab: 0, stok: 999999, category: 'Minuman', tersedia_reguler: true, tersedia_gojek: false, tersedia_grab: false },
  { id: 4, nama_produk: 'Velvet Red Fusion (Hanya Ojol)', harga_reguler: 0, harga_gojek: 33000, harga_grab: 34000, stok: 999999, category: 'Minuman', tersedia_reguler: false, tersedia_gojek: true, tersedia_grab: true },
  { id: 5, nama_produk: 'Aren Brown Sugar Coffee (Hanya Gojek)', harga_reguler: 0, harga_gojek: 23000, harga_grab: 0, stok: 999999, category: 'Minuman', tersedia_reguler: false, tersedia_gojek: true, tersedia_grab: false },
  { id: 6, nama_produk: 'Choco Cheese Splash', harga_reguler: 27000, harga_gojek: 34000, harga_grab: 35000, stok: 999999, category: 'Minuman', tersedia_reguler: true, tersedia_gojek: true, tersedia_grab: true },
  { id: 7, nama_produk: 'Paket Pizza Hemat Slice + Drink', harga_reguler: 35000, harga_gojek: 45000, harga_grab: 46000, stok: 999999, category: 'Paketan', tersedia_reguler: true, tersedia_gojek: true, tersedia_grab: true },
  { id: 8, nama_produk: 'Paket Combo Bertiga Ceria (Eksklusif Ojol)', harga_reguler: 0, harga_gojek: 70000, harga_grab: 72000, stok: 999999, category: 'Paketan', tersedia_reguler: false, tersedia_gojek: true, tersedia_grab: true }
];

export const DEFAULT_CUSTOMERS: Customer[] = [
  { id: '081122334455', nama_pelanggan: 'Siti Aminah', alamat_lengkap: 'Jl. Pajaiyang Lorong 3 No. 12', level_membership: 'VIP', total_poin: 450, created_at: '2026-05-10T08:00:00Z' },
  { id: '082244556677', nama_pelanggan: 'Andi Wijaya', alamat_lengkap: 'Perumahan Pettarani Mas Blok D', level_membership: 'Gold', total_poin: 210, created_at: '2026-05-15T09:30:00Z' },
  { id: '089876543210', nama_pelanggan: 'Rian Hidayat', alamat_lengkap: 'Jl. Alauddin Raya No. 99', level_membership: 'Silver', total_poin: 85, created_at: '2026-05-20T14:15:00Z' }
];

// Helper to calculate previous dates relative to current time
const getPastDateString = (daysAgo: number, hour: number, minute: number): string => {
  const d = new Date(2026, 4, 30); // 30 May 2026
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};

export const DEFAULT_ORDERS: Order[] = [
  {
    id: 1,
    nomor_invoice: 'INV-20260520-001',
    outlet_id: 1,
    staff_id: 2, // Nana (Admin)
    customer_id: '081122334455', // Siti Aminah
    channel: 'Online',
    order_type: 'Kirim',
    metode_pembayaran: 'QRIS',
    status: 'Selesai',
    total_harga_produk: 75000, // 3 Juragan Chocomond (for regular = 3 * 25000)
    ongkir: 15000,
    total_bayar: 90000,
    is_repeat_order: false,
    created_at: getPastDateString(10, 10, 15),
    updated_at: getPastDateString(10, 10, 45)
  },
  {
    id: 2,
    nomor_invoice: 'INV-20260522-001',
    outlet_id: 2,
    staff_id: 4, // Kasir Staff
    customer_id: null,
    channel: 'Offline',
    order_type: 'Ambil Sendiri',
    metode_pembayaran: 'Cash',
    status: 'Selesai',
    total_harga_produk: 44000, // 2 Taro Supreme reguler (2 * 22000)
    ongkir: 0,
    total_bayar: 44000,
    is_repeat_order: false,
    created_at: getPastDateString(8, 14, 20),
    updated_at: getPastDateString(8, 14, 25)
  },
  {
    id: 3,
    nomor_invoice: 'INV-20260524-001',
    outlet_id: 3,
    staff_id: 2, // Nana
    customer_id: '081122334455', // Siti Aminah (Repeat Order)
    channel: 'Online',
    order_type: 'Kirim',
    metode_pembayaran: 'QRIS',
    status: 'Selesai',
    total_harga_produk: 50000, // 2 Juragan Chocomond regular
    ongkir: 10000,
    total_bayar: 60000,
    is_repeat_order: true, // Marked repeat
    created_at: getPastDateString(6, 11, 0),
    updated_at: getPastDateString(6, 11, 30)
  },
  {
    id: 4,
    nomor_invoice: 'INV-20260525-001',
    outlet_id: 2,
    staff_id: 4, // Kasir Staff
    customer_id: '082244556677', // Andi Wijaya
    channel: 'Gojek',
    order_type: 'Kirim',
    metode_pembayaran: 'E-Wallet Ojol',
    status: 'Selesai',
    total_harga_produk: 64000, // 2 Juragan Chocomond harga_ojol = 2 * 32000
    ongkir: 12000,
    total_bayar: 76000,
    is_repeat_order: false,
    created_at: getPastDateString(5, 12, 10),
    updated_at: getPastDateString(5, 12, 40)
  },
  {
    id: 5,
    nomor_invoice: 'INV-20260526-001',
    outlet_id: 1,
    staff_id: 4, // Kasir Staff
    customer_id: null,
    channel: 'Offline',
    order_type: 'Ambil Sendiri',
    metode_pembayaran: 'Cash',
    status: 'Cancel',
    alasan_cancel: 'Salah input flavor oleh Kasir',
    total_harga_produk: 24000, // 1 Royal Matcha regular
    ongkir: 0,
    total_bayar: 24000,
    is_repeat_order: false,
    created_at: getPastDateString(4, 15, 30),
    updated_at: getPastDateString(4, 15, 35)
  },
  {
    id: 6,
    nomor_invoice: 'INV-20260527-001',
    outlet_id: 3,
    staff_id: 2, // Nana
    customer_id: '089876543210', // Rian Hidayat
    channel: 'Online',
    order_type: 'Kirim',
    metode_pembayaran: 'QRIS',
    status: 'Diproses',
    total_harga_produk: 40000, // Aren Coffee + Taro Supreme regular (18000 + 22000)
    ongkir: 15000,
    total_bayar: 55000,
    is_repeat_order: false,
    created_at: getPastDateString(3, 10, 0),
    updated_at: getPastDateString(3, 10, 5)
  },
  {
    id: 7,
    nomor_invoice: 'INV-20260528-001',
    outlet_id: 2,
    staff_id: 3, // Budi (SPV)
    customer_id: '082244556677', // Andi Wijaya (Repeat!)
    channel: 'Online',
    order_type: 'Kirim',
    metode_pembayaran: 'QRIS',
    status: 'Selesai',
    total_harga_produk: 36000, // 2 Aren Brown Sugar (2 * 18000)
    ongkir: 8000,
    total_bayar: 44000,
    is_repeat_order: true,
    created_at: getPastDateString(2, 16, 20),
    updated_at: getPastDateString(2, 16, 50)
  },
  {
    id: 8,
    nomor_invoice: 'INV-20260529-001',
    outlet_id: 1,
    staff_id: 4, // Kasir Staff
    customer_id: null,
    channel: 'Grab',
    order_type: 'Kirim',
    metode_pembayaran: 'E-Wallet Ojol',
    status: 'Selesai',
    total_harga_produk: 92000, // 2 Matcha ojol (30000*2) + 1 Taro ojol (28000) = 88000? Let's fix breakdown:
    // Let's do: 2 Juragan Chocomond ojol (32000 * 2 = 64000) + 1 Taro Supreme ojol (28000) = 92000
    ongkir: 15000,
    total_bayar: 107000,
    is_repeat_order: false,
    created_at: getPastDateString(1, 13, 0),
    updated_at: getPastDateString(1, 13, 30)
  },
  {
    id: 9,
    nomor_invoice: 'INV-20260530-001',
    outlet_id: 2,
    staff_id: 2, // Nana Admin
    customer_id: '081122334455', // Siti Aminah (VIP Repeat)
    channel: 'Online',
    order_type: 'Kirim',
    metode_pembayaran: 'QRIS',
    status: 'Pending',
    total_harga_produk: 54000, // 2 Choco Cheese Splash regular (2 * 27000)
    ongkir: 10000,
    total_bayar: 64000,
    is_repeat_order: true,
    created_at: getPastDateString(0, 11, 30),
    updated_at: getPastDateString(0, 11, 30)
  },
  {
    id: 10,
    nomor_invoice: 'INV-20260530-002',
    outlet_id: 2,
    staff_id: 4, // Kasir Staff
    customer_id: null,
    channel: 'Offline',
    order_type: 'Ambil Sendiri',
    metode_pembayaran: 'Cash',
    status: 'Selesai',
    total_harga_produk: 25000, // 1 Juragan Chocomond regular (1*25000)
    ongkir: 0,
    total_bayar: 25000,
    is_repeat_order: false,
    created_at: getPastDateString(0, 15, 0),
    updated_at: getPastDateString(0, 15, 5)
  }
];

export const DEFAULT_ORDER_ITEMS: OrderItem[] = [
  // Order 1
  { id: 1, order_id: 1, product_id: 1, qty: 3, harga_saat_beli: 25000 },
  // Order 2
  { id: 2, order_id: 2, product_id: 2, qty: 2, harga_saat_beli: 22000 },
  // Order 3
  { id: 3, order_id: 3, product_id: 1, qty: 2, harga_saat_beli: 25000 },
  // Order 4
  { id: 4, order_id: 4, product_id: 1, qty: 2, harga_saat_beli: 32000 }, // ojol price
  // Order 5
  { id: 5, order_id: 5, product_id: 3, qty: 1, harga_saat_beli: 24000 },
  // Order 6
  { id: 6, order_id: 6, product_id: 5, qty: 1, harga_saat_beli: 18000 },
  { id: 7, order_id: 6, product_id: 2, qty: 1, harga_saat_beli: 22000 },
  // Order 7
  { id: 8, order_id: 7, product_id: 5, qty: 2, harga_saat_beli: 18000 },
  // Order 8
  { id: 9, order_id: 8, product_id: 1, qty: 2, harga_saat_beli: 32000 }, // ojol
  { id: 10, order_id: 8, product_id: 2, qty: 1, harga_saat_beli: 28000 }, // ojol
  // Order 9
  { id: 11, order_id: 9, product_id: 6, qty: 2, harga_saat_beli: 27000 },
  // Order 10
  { id: 12, order_id: 10, product_id: 1, qty: 1, harga_saat_beli: 25000 }
];

// Admin/Staff bonuses (1% of total_harga_produk of 'Selesai' orders made/inputted by users)
export const DEFAULT_BONUSES: Bonus[] = [
  { id: 1, staff_id: 2, order_id: 1, nominal_bonus: 750, status_bonus: 'Cair', created_at: getPastDateString(10, 10, 45) },
  { id: 2, staff_id: 4, order_id: 2, nominal_bonus: 440, status_bonus: 'Cair', created_at: getPastDateString(8, 14, 25) },
  { id: 3, staff_id: 2, order_id: 3, nominal_bonus: 500, status_bonus: 'Cair', created_at: getPastDateString(6, 11, 30) },
  { id: 4, staff_id: 4, order_id: 4, nominal_bonus: 640, status_bonus: 'Cair', created_at: getPastDateString(5, 12, 40) },
  { id: 5, staff_id: 2, order_id: 6, nominal_bonus: 400, status_bonus: 'Pending', created_at: getPastDateString(3, 10, 5) },
  { id: 6, staff_id: 3, order_id: 7, nominal_bonus: 360, status_bonus: 'Cair', created_at: getPastDateString(2, 16, 50) },
  { id: 7, staff_id: 4, order_id: 8, nominal_bonus: 920, status_bonus: 'Cair', created_at: getPastDateString(1, 13, 30) },
  { id: 8, staff_id: 2, order_id: 9, nominal_bonus: 540, status_bonus: 'Pending', created_at: getPastDateString(0, 11, 30) },
  { id: 9, staff_id: 4, order_id: 10, nominal_bonus: 250, status_bonus: 'Cair', created_at: getPastDateString(0, 15, 5) }
];

export const DEFAULT_AUDIT_LOGS: AuditLog[] = [
  {
    id: 1,
    order_id: 5,
    user_id: 3, // Budi (SPV_Kasir) approved
    aksi: 'CANCEL_ORDER',
    alasan: 'Kasir salah klik rasa matcha dan baru lapor ke spv karena pembeli minta cancel sebelum diproduksi.',
    waktu: getPastDateString(4, 15, 35)
  }
];
