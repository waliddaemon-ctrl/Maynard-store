-- =====================================================================
-- MAYNARD'S STORE — قاعدة البيانات (الإصدار 2)
-- الصق الملف كاملاً في Supabase → SQL Editor → Run
-- آمن للتشغيل على قاعدة جديدة أو على قاعدة الإصدار 1 (لا يحذف أي بيانات)
-- =====================================================================
create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ---------------------------------------------------------------- المنتجات
create table if not exists public.products (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  name         text not null,
  description  text not null default '',
  unit_price   integer not null check (unit_price >= 0),
  old_price    integer check (old_price is null or old_price >= 0),
  features     text[] not null default '{}',
  images       text[] not null default '{}',
  bundles      jsonb  not null default '[]',   -- [{"qty":2,"total":8000,"freeShip":false,"label":"قطعتان","tag":""}]
  reviews      jsonb  not null default '[]',   -- [{"name":"..","city":"..","text":"..","stars":5}]
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
alter table public.products add column if not exists category   text    not null default '';
alter table public.products add column if not exists stock      integer check (stock is null or stock >= 0); -- null = غير محدود
alter table public.products add column if not exists options    jsonb   not null default '[]';              -- [{"name":"المقاس","values":["S","M"]}]
alter table public.products add column if not exists sort_order integer not null default 0;
drop trigger if exists trg_products_updated on public.products;
create trigger trg_products_updated before update on public.products
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------- الطلبيات
create table if not exists public.orders (
  id             uuid primary key default gen_random_uuid(),
  ref            text not null unique,
  product_id     uuid references public.products(id) on delete set null,
  product_name   text not null,
  bundle_label   text not null,
  qty            integer not null check (qty >= 1),
  customer_name  text not null,
  phone          text not null check (phone ~ '^0[567][0-9]{8}$'),
  wilaya_code    integer not null check (wilaya_code between 1 and 58),
  wilaya_name    text not null,
  commune        text not null,
  address        text not null default '',
  delivery_type  text not null check (delivery_type in ('home','desk')),
  subtotal       integer not null check (subtotal >= 0),
  shipping       integer not null check (shipping >= 0),
  total          integer not null check (total >= 0),
  status         text not null default 'new',
  ip_hash        text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
alter table public.orders add column if not exists variant     text    not null default '';
alter table public.orders add column if not exists coupon_code text;
alter table public.orders add column if not exists discount    integer not null default 0;
alter table public.orders add column if not exists note        text    not null default '';
alter table public.orders add column if not exists tracking    text    not null default '';
alter table public.orders add column if not exists source      text    not null default '';  -- مصدر الإعلان (utm_source)

alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add  constraint orders_status_check
  check (status in ('new','confirmed','shipping','delivered','returned','cancelled'));

create index if not exists idx_orders_created on public.orders (created_at desc);
create index if not exists idx_orders_status  on public.orders (status);
create index if not exists idx_orders_phone   on public.orders (phone, created_at desc);
create index if not exists idx_orders_ip      on public.orders (ip_hash, created_at desc);
drop trigger if exists trg_orders_updated on public.orders;
create trigger trg_orders_updated before update on public.orders
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------- الإعدادات (صف واحد)
create table if not exists public.settings (
  id               integer primary key default 1 check (id = 1),
  brand            text not null default 'MAYNARD''S STORE',
  tagline          text not null default '',
  signature        text not null default '',
  whatsapp         text not null default '',
  warranty_days    integer not null default 7,
  meta_pixel_id    text not null default '',
  tiktok_pixel_id  text not null default '',
  shipping_zones   jsonb not null default
    '{"A":[600,400],"B":[800,500],"C":[1000,700],"D":[1400,900],"E":[1800,1200]}',
  updated_at       timestamptz not null default now()
);
alter table public.settings add column if not exists announcement      text    not null default '';
alter table public.settings add column if not exists free_shipping_min integer not null default 0;     -- 0 = معطّل
alter table public.settings add column if not exists instagram         text    not null default '';
alter table public.settings add column if not exists facebook          text    not null default '';
alter table public.settings add column if not exists tiktok_url        text    not null default '';
alter table public.settings add column if not exists policy            text    not null default '';
alter table public.settings add column if not exists store_open        boolean not null default true;
insert into public.settings (id) values (1) on conflict (id) do nothing;
update public.settings set brand = 'MAYNARD''S STORE' where id = 1 and brand = 'علامتي';

-- ---------------------------------------------------------------- أكواد الخصم
create table if not exists public.coupons (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique check (code ~ '^[A-Z0-9_-]{3,30}$'),
  kind        text not null check (kind in ('percent','fixed')),
  value       integer not null check (value > 0),
  min_total   integer not null default 0,
  max_uses    integer not null default 0,        -- 0 = غير محدود
  used_count  integer not null default 0,
  expires_at  timestamptz,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------- الطلبات المتروكة (زبائن كتبوا رقمهم ولم يؤكدوا)
create table if not exists public.leads (
  id            uuid primary key default gen_random_uuid(),
  phone         text not null unique check (phone ~ '^0[567][0-9]{8}$'),
  name          text not null default '',
  wilaya_name   text not null default '',
  product_id    uuid references public.products(id) on delete set null,
  product_name  text not null default '',
  source        text not null default '',
  ip_hash       text,
  contacted     boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists idx_leads_updated on public.leads (updated_at desc);
create index if not exists idx_leads_ip on public.leads (ip_hash, updated_at desc);

-- ---------------------------------------------------------------- القائمة السوداء
create table if not exists public.blocked_phones (
  phone       text primary key check (phone ~ '^0[567][0-9]{8}$'),
  reason      text not null default '',
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------- دوال مساعدة (للخادم فقط)
create or replace function public.decrement_stock(pid uuid, n integer)
returns void language sql as $$
  update public.products set stock = greatest(stock - n, 0) where id = pid and stock is not null;
$$;
create or replace function public.use_coupon(c text)
returns void language sql as $$
  update public.coupons set used_count = used_count + 1 where code = c;
$$;
revoke execute on function public.decrement_stock(uuid, integer) from public, anon, authenticated;
revoke execute on function public.use_coupon(text)               from public, anon, authenticated;

-- ---------------------------------------------------------------- الأمان (RLS)
-- الخادم يستعمل service_role. المفتاح العام (anon) لا يرى إلا المنتجات المفعّلة.
alter table public.products       enable row level security;
alter table public.orders         enable row level security;
alter table public.settings       enable row level security;
alter table public.coupons        enable row level security;
alter table public.leads          enable row level security;
alter table public.blocked_phones enable row level security;

drop policy if exists "public read active products" on public.products;
create policy "public read active products" on public.products
  for select to anon, authenticated using (is_active = true);

-- ---------------------------------------------------------------- مخزن صور المنتجات (عام للقراءة)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('products', 'products', true, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

-- ---------------------------------------------------------------- منتج تجريبي
insert into public.products (slug, name, description, unit_price, old_price, features, bundles, category)
values (
  'royal-edition', 'الإصدار الملكي',
  'منتج تجريبي — عدّل الاسم والوصف والصور والأسعار من لوحة التحكم /admin.',
  4500, 6500,
  array['جودة ممتازة','تصميم عصري','مقاوم للاستخدام اليومي','هدية مثالية'],
  '[{"qty":1,"total":4500,"freeShip":false,"label":"قطعة واحدة","tag":""},
    {"qty":2,"total":8000,"freeShip":false,"label":"قطعتان","tag":"وفّر 1000 دج"},
    {"qty":3,"total":11000,"freeShip":true,"label":"3 قطع","tag":"توصيل مجاني"}]',
  'مختارات'
) on conflict (slug) do nothing;

-- =====================================================================
-- الإصدار 2.1 — الأرباح والمصاريف + إرجاع المخزون عند الإلغاء
-- =====================================================================
alter table public.products add column if not exists cost_price integer not null default 0;  -- تكلفة القطعة (لحساب الربح)
alter table public.orders   add column if not exists cost       integer not null default 0;  -- تكلفة الطلب وقت تسجيله

create table if not exists public.expenses (
  id          uuid primary key default gen_random_uuid(),
  label       text not null,                       -- مثال: إعلانات فيسبوك، تغليف
  amount      integer not null check (amount >= 0),
  spent_on    date not null default current_date,
  created_at  timestamptz not null default now()
);
create index if not exists idx_expenses_date on public.expenses (spent_on desc);
alter table public.expenses enable row level security;   -- بلا سياسات: الخادم فقط

create or replace function public.increment_stock(pid uuid, n integer)
returns void language sql as $$
  update public.products set stock = stock + n where id = pid and stock is not null;
$$;
revoke execute on function public.increment_stock(uuid, integer) from public, anon, authenticated;

-- تحصين الدوال (search_path ثابت)
alter function public.set_updated_at() set search_path = public;
alter function public.decrement_stock(uuid, integer) set search_path = public;
alter function public.increment_stock(uuid, integer) set search_path = public;
alter function public.use_coupon(text) set search_path = public;
