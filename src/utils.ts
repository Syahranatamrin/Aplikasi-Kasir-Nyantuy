/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Formats a number to Indonesian Rupiah currency format.
 * E.g., 25000 -> "Rp 25.000"
 */
export function formatRupiah(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(value);
}

/**
 * Formats standard ISO date strings to human-readable format.
 * E.g., "2026-05-30T10:00:00Z" -> "30 Mei 2026, 17:00"
 */
export function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  
  const options: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  };
  
  return new Intl.DateTimeFormat('id-ID', options).format(date);
}

/**
 * Generates an invoice number like INV-20260530-001
 */
export function generateInvoiceNumber(sequence: number): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const seqStr = String(sequence).padStart(3, '0');
  
  return `INV-${year}${month}${day}-${seqStr}`;
}

/**
 * Generates a random phone number for dummy customers
 */
export function generateRandomPhone(): string {
  const randNum = Math.floor(10000000 + Math.random() * 90000000);
  return `0812${randNum}`;
}
