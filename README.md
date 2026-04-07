# Booking System

Turborepo tabanlı monorepo: seans rezervasyonu için **Next.js (App Router)** arayüzü ve **NestJS** REST API’si, **PostgreSQL** üzerinde **Drizzle ORM** ile yönetilir. İstek gövdeleri ve paylaşılan tipler **Zod** ile doğrulanır; web arayüzü **Tailwind CSS** kullanır.

---

## Mimari Özet

| Katman | Teknoloji | Konum |
|--------|-----------|--------|
| Monorepo | [Turborepo](https://turbo.build/) | Kök `turbo.json`, npm workspaces |
| Frontend | [Next.js 16](https://nextjs.org/) App Router | `apps/web` |
| Backend | [NestJS 11](https://nestjs.com/) | `apps/api` |
| ORM | [Drizzle ORM](https://orm.drizzle.team/) | `apps/api/src/db` |
| Şema / doğrulama | [Zod](https://zod.dev/) | `packages/shared` |
| Stil | [Tailwind CSS](https://tailwindcss.com/) | `apps/web` |

### Paketler (`packages/`)

- **`@repo/shared`**: `BookingSchema`, `SessionSchema`, demo kullanıcı `SEED_DEMO_USER_ID`; ayrıca randevu tarih/saat mantığı için **İstanbul (`Europe/Istanbul`)** takvim ve saat yardımcıları (`getIstanbulYmd`, `getIstanbulHour`, müsait slot filtreleme vb.).
- **`@repo/ui`**, **`@repo/eslint-config`**, **`@repo/typescript-config`**: Ortak UI ve araç zinciri.

### Uygulamalar (`apps/`)

- **`web`**: Profil ve rezervasyon arayüzü (Tailwind). API tabanı şu an `BookingWidget` içinde `http://127.0.0.1:3001` olarak sabittir.
- **`api`**: `GET /bookings/available`, `POST /bookings`; CORS ile `http://localhost:3000` ve `http://127.0.0.1:3000` için açıktır; dinlediği port `3001` (`apps/api/src/main.ts`).
- **`docs`**: Örnek dokümantasyon uygulaması (Next.js); `npm run dev` ile birlikte **3002** portunda çalışır (`api` ile port çakışmaması için).

---

## Gereksinimler

- **Node.js** ≥ 18  
- **npm** (repoda `packageManager` sabitlenmiştir)  
- **PostgreSQL** (bulut: [Neon](https://neon.tech/) önerilir; veya yerel Postgres)

---

## Kurulum

```bash
git clone <repository-url> booking-system
cd booking-system
npm install
```

Geliştirme için tüm uygulamaları birlikte çalıştırmak:

```bash
npm run dev
```

Belirli bir uygulama:

```bash
npx turbo dev --filter=web
npx turbo dev --filter=api
npx turbo dev --filter=docs
```

`api` yeniden başlatılırken **3001** dolu kalabiliyorsa: `npm run kill-port --workspace=api`.

---

## Veritabanı Kurulumu (Neon veya Yerel Postgres)

### 1. Veritabanı ve bağlantı dizesi

1. [Neon](https://neon.tech/) üzerinde yeni bir proje oluşturun veya yerel Postgres çalıştırın.  
2. **Connection string** (ör. `postgresql://user:pass@host/db?sslmode=require`) alın.

### 2. Ortam değişkenleri

Repoda kökte `.env.example` vardır; API için `apps/api/.env` oluşturun:

```bash
cp .env.example apps/api/.env
# Gerekirse apps/api/.env içinde DATABASE_URL değerini düzenleyin
```

`apps/api/.env` örneği:

```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DB?sslmode=require
```

> Üretimde asla gerçek şifreleri repoya commit etmeyin; `.env` `.gitignore` içindedir.

### 3. Şemayı veritabanına uygulama (Drizzle Push)

API paketinden:

```bash
cd apps/api
npx drizzle-kit push
```

Bu komut `drizzle.config.ts` ve `src/db/schema.ts` tanımlarına göre tabloları (`users`, `sessions`, `bookings`) oluşturur veya günceller.

### 4. Örnek kullanıcı (seed)

Rezervasyonların `userId` foreign key’i geçerli bir kullanıcıya ihtiyaç duyar. Sabit bir demo kullanıcı eklemek için:

```bash
cd apps/api
npm run seed
```

Çıktıda `SEED_DEMO_USER_ID` değeri görüntülenir; bu UUID **`@repo/shared` içinde tanımlıdır** ve `BookingWidget` aynı değeri kullanır. Seed, aynı `id` ile tekrar çalıştırıldığında çakışmayı `onConflictDoNothing` ile yok sayar.

**Özet sıra:**

1. `apps/api/.env` → `DATABASE_URL`  
2. `npx drizzle-kit push` ( `apps/api` içinde )  
3. `npm run seed` ( `apps/api` içinde )

---

## API Dokümantasyonu

Taban URL: `http://localhost:3001` veya `http://127.0.0.1:3001`.

### `GET /bookings/available`

Belirli bir gün için **müsait** saat dilimlerini döndürür (09:00–16:00 arası standart 1 saatlik slotlar; veritabanında dolu olanlar çıkarılmış).

**İş kuralları (takvim/saat):** Tarih ve “bugün / geçmiş saat” değerlendirmesi **`Europe/Istanbul`** zaman dilimine göre yapılır. Sorgu tarihi İstanbul’da **bugün** ise, yalnızca **şu anki İstanbul saatinden büyük** saat dilimleri listelenir (ör. saat 20:00 iken 09:00–20:00 dönmez). **`POST /bookings`** geçmiş bir güne veya (İstanbul’da bugün için) geçmiş bir saat dilimine izin vermez (`400`). Web uygulaması geçmiş günlerde müsaitlik isteği göndermez ve bugünün geçmiş saatlerini seçilemez gösterir.

| Parametre | Konum | Zorunlu | Açıklama |
|-----------|--------|---------|----------|
| `date` | Query | Evet | `YYYY-MM-DD` |

**Örnek:** `GET /bookings/available?date=2026-04-07`

**Başarılı yanıt:** `200 OK`, gövde: `string[]` (örn. `["11:00","12:00",...]`).

### `POST /bookings`

Yeni rezervasyon oluşturur. Gövde **Zod `BookingSchema`** ile doğrulanır.

| Alan | Tip | Açıklama |
|------|-----|----------|
| `userId` | string (UUID) | Geçerli `users.id` (demo için seed sonrası `SEED_DEMO_USER_ID`) |
| `date` | string / tarih | ISO veya `BookingSchema`’nın kabul ettiği biçim |
| `timeSlot` | string | Örn. `09:00` |

**Örnek gövde:**

```json
{
  "userId": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11",
  "date": "2026-04-07",
  "timeSlot": "10:00"
}
```

**Başarılı yanıt:** `201` / oluşturulan kayıt (Nest varsayılanlarına göre).  
**Çakışma:** Aynı `date` + `timeSlot` için kayıt varsa `409 Conflict`, mesaj: `Bu seans zaten dolu`.  
**Doğrulama / iş kuralı:** `400 Bad Request` — örneğin geçmiş bir takvim günü veya (İstanbul’da bugün için) **geçmiş veya içinde bulunulan saat dilimi** seçildiğinde.

**Not:** Geçmiş günlere ve bugünün İstanbul saatine göre geçmiş slotlara rezervasyon hem API hem web tarafında engellenir.

---

## Testler

API birim testleri **Jest** ile çalışır; `BookingsService` içinde Drizzle **`../db` modülü mock’lanır** (çifte rezervasyon, geçmiş tarih/saat ve İstanbul “bugün” slot filtreleme senaryoları dahil).

```bash
npm run test --workspace=api
```

Monorepo kökünden:

```bash
npm test
```

---

## Diğer Komutlar

| Komut | Açıklama |
|--------|----------|
| `npm run build` | Tüm paketlerde `turbo run build` |
| `npm run lint` | ESLint |
| `npm run check-types` | TypeScript kontrolü |
| `npm run db:studio --workspace=api` | Drizzle Studio |

---

## Teslimat Kontrol Listesi

- [x] Turborepo + Next.js + NestJS + Drizzle + Zod + Tailwind  
- [x] Neon / Postgres `DATABASE_URL` ile çalışma  
- [x] `drizzle-kit push` ve `npm run seed` ile şema ve demo kullanıcı  
- [x] API uçları ve demo kullanıcı kimliğinin dokümantasyonu  
- [x] `BookingsService` birim testleri (mock; çifte rezervasyon, geçmiş gün/saat, İstanbul bugün filtresi)

---

## Lisans

Özel / case projesi — lisansı kurumunuzun politikasına göre ekleyin.
