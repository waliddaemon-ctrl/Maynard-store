import { NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import { db } from '@/lib/supabase';
import { isAdminRequest } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const STATUSES = ['new', 'confirmed', 'shipping', 'delivered', 'returned', 'cancelled'];

/* ============================================================================
   ⚠️ أعمدة الملف لكل شركة توصيل — تأكد منها قبل الرفع الأول!
   قوالب الاستيراد تتغير من فترة لأخرى. حمّل نموذج الاستيراد الرسمي من حسابك في
   Yalidine / ZR Express وطابق أسماء الأعمدة وترتيبها هنا (عدّل headers و row فقط).
   ============================================================================ */
const COMPANIES = {
  yalidine: {
    headers: ['reference', 'nom et prénom', 'téléphone', 'téléphone 2', 'code wilaya', 'wilaya', 'commune',
      'adresse', 'produit', 'montant', 'remarque', 'stop desk'],
    row: o => [o.ref, o.customer_name, o.phone, '', o.wilaya_code, o.wilaya_name, o.commune,
      o.address || o.commune, `${o.product_name}${o.variant ? ' (' + o.variant + ')' : ''} × ${o.qty}`, o.total, o.note || '', o.delivery_type === 'desk' ? 'oui' : 'non']
  },
  zr: {
    headers: ['Référence', 'Client', 'Téléphone', 'Wilaya', 'Commune', 'Adresse', 'Produit', 'Quantité',
      'Montant à encaisser', 'Type de livraison'],
    row: o => [o.ref, o.customer_name, o.phone, o.wilaya_name, o.commune, o.address || o.commune,
      o.product_name + (o.variant ? ' (' + o.variant + ')' : ''), o.qty, o.total, o.delivery_type === 'desk' ? 'Stop Desk' : 'Domicile']
  }
};

// يمنع تنفيذ معادلات Excel من نص الزبون (CSV injection)
const safeCell = v => {
  const s = String(v ?? '');
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
};

export async function GET(req) {
  if (!(await isAdminRequest(req))) return NextResponse.json({ error: 'غير مصرّح' }, { status: 401 });
  const sp = req.nextUrl.searchParams;
  const company = COMPANIES[sp.get('company')] ? sp.get('company') : 'yalidine';
  const format = sp.get('format') === 'csv' ? 'csv' : 'xlsx';
  const status = sp.get('status');
  const ids = (sp.get('ids') || '').split(',').filter(Boolean);

  let q = db().from('orders').select('*').order('created_at', { ascending: true }).limit(5000);
  if (ids.length) q = q.in('id', ids);
  else if (STATUSES.includes(status)) q = q.eq('status', status);
  const { data, error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const cfg = COMPANIES[company];
  const rows = (data || []).map(cfg.row);
  const name = `orders-${company}-${new Date().toISOString().slice(0, 10)}`;

  if (format === 'csv') {
    // BOM + فاصلة منقوطة: يفتح بشكل صحيح في Excel بالعربية/الفرنسية
    const csv = '﻿' + [cfg.headers, ...rows.map(r => r.map(safeCell))]
      .map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\r\n');
    return new Response(csv, { headers: {
      'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${name}.csv"`, 'Cache-Control': 'no-store'
    } });
  }

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Orders');
  ws.addRow(cfg.headers).font = { bold: true };
  rows.forEach(r => ws.addRow(r.map(v => (typeof v === 'string' ? v : v))));
  ws.columns.forEach(c => (c.width = 20));
  // الهاتف نصّ كي لا يضيع الصفر الأول
  const phoneCol = cfg.headers.findIndex(h => /phone|téléphone/i.test(h)) + 1;
  if (phoneCol) ws.getColumn(phoneCol).numFmt = '@';
  const buf = await wb.xlsx.writeBuffer();
  return new Response(buf, { headers: {
    'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'Content-Disposition': `attachment; filename="${name}.xlsx"`, 'Cache-Control': 'no-store'
  } });
}
