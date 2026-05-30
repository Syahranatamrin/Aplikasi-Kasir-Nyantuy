/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Outlet {
  id: number;
  nama_outlet: string;
  alamat: string;
}

export type UserRole = 'Owner' | 'Admin' | 'SPV_Kasir' | 'Kasir';

export interface User {
  id: number;
  nama_user: string;
  role: UserRole;
  pin_akses: string; // 6-digit PIN
  outlet_id: number; // Foreign Key to Outlet
  foto_profil?: string;
}

export type MembershipLevel = 'Silver' | 'Gold' | 'VIP';

export interface Customer {
  id: string; // phone_number is used as the unique ID / phone_number
  nama_pelanggan: string;
  alamat_lengkap: string;
  level_membership: MembershipLevel;
  total_poin: number;
  created_at: string;
}

export interface Product {
  id: number;
  nama_produk: string;
  harga_reguler: number;
  harga_gojek?: number;
  harga_grab?: number;
  stok: number;
  image?: string;
  category?: string;
  tersedia_reguler?: boolean;
  tersedia_gojek?: boolean;
  tersedia_grab?: boolean;
}

export type OrderChannel = 'Online' | 'Offline' | 'Gojek' | 'Grab';
export type OrderType = 'Kirim' | 'Ambil Sendiri';
export type OrderStatus = 'Pending' | 'Diproses' | 'Selesai' | 'Cancel';
export type PaymentMethod = 'Cash' | 'QRIS' | 'E-Wallet Ojol';

export interface Order {
  id: number;
  nomor_invoice: string;
  outlet_id: number;
  staff_id: number; // WHO INPUTTED (User.id)
  customer_id: string | null; // Customer ID (Phone Number) if loyalty/repeat order, null if anonymous Offline
  channel: OrderChannel;
  order_type: OrderType;
  metode_pembayaran: PaymentMethod;
  status: OrderStatus;
  alasan_cancel?: string;
  total_harga_produk: number;
  ongkir: number;
  total_bayar: number;
  is_repeat_order: boolean;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  qty: number;
  harga_saat_beli: number; // to lock historical rate
}

export interface Bonus {
  id: number;
  staff_id: number; // user_id of Admin/SPV who gets the bonus
  order_id: number;
  nominal_bonus: number;
  status_bonus: 'Pending' | 'Cair'; // 'Pending' for Pending/Diproses, 'Cair' for Selesai. Erased or set 0 if Cancelled.
  created_at: string;
}

export interface AuditLog {
  id: number;
  order_id: number;
  user_id: number; // User.id who executed the action
  aksi: 'CANCEL_ORDER' | 'EDIT_ORDER' | 'CREATE_ORDER' | 'STATUS_CHANGE';
  alasan: string;
  waktu: string;
}
