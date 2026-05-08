# Pusat Monitoring Layanan — Dashboard Komando Operasional

Ini adalah aplikasi dashboard monitoring untuk tim Support Engineer dan System Administrator. Tujuannya supaya tim bisa melihat status semua layanan penting dalam sekali pandang, dengan update otomatis setiap 15 detik, dan tetap berfungsi normal meski API error.

**Stack teknologi**: Angular 18 + RxJS + TypeScript + CSS biasa (tanpa framework CSS)

---

## 📋 Isi Halaman

1. [🚀 Cara Setup](#-cara-setup)
2. [🤔 Kenapa Dibikin Begini?](#-kenapa-dibikin-begini)
3. [📸 Cara Testing & Ambil Screenshots](#-cara-testing--ambil-screenshots)

---

## 🚀 Cara Setup

### Yang Dibutuhkan
- Node.js versi 18 keatas (sudah coba dengan v20)
- npm versi 9 keatas
- Git (buat clone repo)

### Langkah-Langkah Menjalankan

**1. Clone repo ke komputer**
```bash
git clone <link-repo-kamu>
cd noccommandcenter-main
```

**2. Install semua package yang dibutuhkan**
```bash
npm install
```
> Catatan: TypeScript versinya di-lock ke 5.5.4 biar kompatibel dengan Angular 18.

**3. Jalankan di mode development**
```bash
npm start
```
Abis itu buka di browser ke `http://localhost:4200`

**4. Buat build production**
```bash
npm run build
```
Hasil build ada di folder `dist/browser`

**5. Cek code quality (lint & format)**
```bash
npm run lint
```

### Command-Command Penting

| Command | Apa Fungsinya |
|---------|--------------|
| `npm start` | Jalankan dev server |
| `npm run dev` | Sama kayak `npm start` |
| `npm run build` | Bikin build untuk production |
| `npm run lint` | Cek dan rapiin code format |

---

## 🤔 Kenapa Dibikin Begini?

### Masalahnya Apa?

Tim monitoring butuh tools yang bisa:
- ✅ **Cepat dibaca**: Lihat status semua layanan cuma dalam 3 detik
- ✅ **Update live**: Tahu perubahan status dalam 15 detik
- ✅ **Tetap hidup**: Nggak crash kalau API bermasalah
- ✅ **Bisa detail**: Bisa lihat log per-layanan kalau perlu

**Masalah dengan dashboard biasa:**
- ❌ Terlalu banyak teks → susah dibaca dari jauh
- ❌ Update lambat → terlambat deteksi masalah
- ❌ Crash kalau API error → tidak bisa diandalkan
- ❌ Terlalu kompleks → penggunanya pusing

### Solusinya Gimana?

#### 1️⃣ Pilih Angular + RxJS (bukan React)

**Kenapa:**
- RxJS punya fitur `BehaviorSubject` yang perfect buat polling data
- Angular punya lifecycle management yang bagus
- Bisa control memory leak dengan `takeUntilDestroyed()`
- Performa lebih presisi dengan `OnPush` change detection

**Contoh code:**
```typescript
// Timer polling yang rapi dan tidak memory leak
timer(0, 15_000)
  .pipe(
    switchMap(() => this.mockFetch()),
    takeUntilDestroyed(this.destroyRef)  // Auto-stop kalau component dihancurkan
  )
  .subscribe();
```

#### 2️⃣ Update 15 Detik + Countdown Visual

**Kenapa 15 detik:**
- Cukup cepat buat deteksi masalah
- Nggak kebanyakan makan resource
- User punya waktu buat react

**Countdown visual:**
- User tahu kapan update berikutnya
- Nggak ada surprise tiba-tiba
- Sistem punya 2 timer:
  - **Timer utama (15s)**: Ambil data layanan
  - **Timer countdown (1s)**: Tampilkan angka countdown

**Hasilnya:** Di bagian atas dashboard tampil `Live update: 15s → 14s → ... → 0s → 15s`

#### 3️⃣ Tetap Ada Data Kalau API Error

**Masalahnya:** Kalau API error, dashboard jangan blank.

**Solusinya:** Simpan data lama dan tampilkan terus:

```typescript
catchError((error: ApiError) => {
  this.errorSubject.next(error);         // Tampilkan error banner
  return of(this.servicesSubject.value); // Tapi tetap tampilkan data lama
})
```

**Hasilnya:**
- Error 404 → Muncul banner error, tapi daftar layanan tetap ada
- Error 500 → Sama, dashboard tetap bisa dipakai
- User tetap bisa: klik layanan, ganti mode, reset
- Nggak perlu refresh manual

#### 4️⃣ Desain yang Mudah Dibaca

**Layout-nya:**

```
Bagian Atas:
├─ Title dan ringkasan status
├─ Kotak: Berapa yang UP, WARNING, DOWN
└─ Progress bar: Persentase setiap status

Bagian Bawah (2 kolom):
├─ Kiri: Daftar semua layanan (card-card kecil)
└─ Kanan: Detail log dari layanan yang dipilih
```

**Warna-warnanya:**

| Status | Warna | Artinya |
|--------|-------|---------|
| **UP** | Tosca (#2dd4bf) | Lancar, sehat |
| **WARNING** | Kuning (#facc15) | Ada masalah kecil |
| **DOWN** | Merah (#ef4444) | Rusak, kritis |

Warna dipilih supaya:
- ✅ Kontras bagus di background gelap
- ✅ Bisa dilihat orang yang colorblind
- ✅ Terlihat dari jauh

#### 5️⃣ Urutan Layanan: Masalah Dulu

Layanan di-urutkan: **DOWN dulu > WARNING > UP**

Jadi yang error langsung terlihat di paling atas. Nggak usah scroll panjang.

### Bagaimana Data Ngalir?

```
Monitoring Service (Sumber Data):
├─ Punya data layanan (terupdate otomatis)
├─ Punya status error (kalau API error)
├─ Punya timer countdown
└─ Punya mock data (8 layanan palsu)
         ↓
App Component (Controller):
├─ Baca data dari service
├─ Tangani click user
├─ Update tampilan
└─ Show/hide error banner
         ↓
Template HTML (Tampilan):
├─ Tampilkan hero section (ringkasan)
├─ Tampilkan error banner (kalau ada error)
├─ Tampilkan daftar layanan (kiri)
└─ Tampilkan log detail (kanan)
```

### Data Mock (Data Palsu untuk Demo)

Aplikasi punya 8 layanan mock:
- Auth Gateway, Payments API, Search Cluster, Notifications Worker
- Billing Service, CDN Edge, Analytics Pipeline, ML Inference

**Status berubah random setiap 15 detik:**
- 8% chance jadi DOWN (error)
- 17% chance jadi WARNING (ada masalah)
- 75% chance jadi UP (lancar)

**Log juga di-generate:**
- 8 baris log per fetch
- 3 tipe: INFO (tosca), WARN (kuning), ERROR (merah)
- Pesan-pesan realistis

---

## � Cara Testing & Ambil Screenshots

### Test 1: Countdown & Update Live

**Cara jalanin:**
```bash
npm start
# Buka browser ke http://localhost:4200
```

**Harus terlihat:**
1. Di bagian atas ada tulisan "Live update: 15s"
2. Angkanya mundur: 15 → 14 → 13 → ... → 0 → 15 (reset)
3. Setiap 15 detik, data layanan berubah
4. Heartbeat di setiap layanan berubah (misalnya "5s lalu" jadi "20s lalu")

**Screenshot yang harus diambil:**
- Screenshot 1: Bagian atas (hero section) dengan ringkasan tiles
- Screenshot 2: Countdown di topbar saat "8s" atau "3s"
- Screenshot 3: Daftar layanan dengan warna berbeda (ada yang hijau, kuning, merah)

---

### Test 2: Error 404 (Endpoint Hilang)

**Cara jalanin:**
1. Buka app dalam mode normal (tombol "Live" aktif)
2. Klik tombol **"404"** di bagian atas
3. Lihat apa yang berubah

**Yang seharusnya terjadi:**

```
SEBELUM klik 404:
- Daftar layanan: Normal ada
- Log detail: Tampil normal
- Banner error: Nggak ada

SESUDAH klik 404:
- ⚠️ BANNER ERROR muncul:
  "API Error 404"
  "Not Found — monitoring endpoint missing"
- Daftar layanan: TETAP ADA (data lama)
- Ringkasan: TETAP JALAN
- Log detail: Tampil error "404 — Log stream unavailable (404)"
- Countdown: TETAP MUNDUR NORMAL
```

**Screenshot yang harus diambil:**
- Screenshot 4: Dashboard dengan banner error 404
- Screenshot 5: Bagian log menunjukkan error message 404
- Screenshot 6: Daftar layanan tetap ada (buktiin resilience)

---

### Test 3: Error 500 (Server Rusak)

**Cara jalanin:**
1. Klik tombol **"500"** di bagian atas
2. Lihat apa yang berubah

**Yang seharusnya terjadi:**

```
SESUDAH klik 500:
- ⚠️ BANNER ERROR:
  "API Error 500"
  "Internal Server Error — telemetry pipeline crashed"
- Daftar layanan: TETAP ADA
- Log detail: Error message "500 — Log stream unavailable (500)"
- Polling: TETAP JALAN BIASA
```

**Screenshot yang harus diambil:**
- Screenshot 7: Dashboard dengan banner error 500
- Screenshot 8: Bandingkan message 500 vs 404 (beda)

---

### Test 4: Kembali Normal (Recovery)

**Cara jalanin:**
1. Saat mode 404 atau 500 aktif
2. Klik tombol **"Live"** di bagian atas
3. Lihat recovery

**Yang seharusnya terjadi:**
- Banner error hilang
- Log kembali normal
- Data mulai update lagi

**Screenshot yang harus diambil:**
- Screenshot 9: Dashboard setelah recovery (error hilang, normal lagi)

---

### Test 5: Klik Layanan Beda (Deep Dive)

**Cara jalanin:**
1. Mode normal
2. Klik service card lain (misalnya "Payments API")
3. Lihat detail update

**Yang seharusnya terjadi:**
- Card yang diklik jadi "active" (ada glow cyan)
- Bagian kanan (log) update dengan layanan baru
- Log entries berubah sesuai layanan
- Heartbeat update

**Screenshot yang harus diambil:**
- Screenshot 10: Layanan yang dipilih dengan log detail ter-update

---

### Test 6: Responsive (Desktop, Tablet, Mobile)

**Cara jalanin (pakai DevTools F12):**
1. Buka DevTools (tekan F12)
2. Klik icon device/responsive (atau Ctrl+Shift+M)
3. Test di berbagai ukuran

**Desktop (1024px):**
- Daftar layanan + log detail side-by-side (2 kolom)

**Tablet (768px):**
- Mulai jadi 1 kolom
- Heronya full-width

**Mobile (375px):**
- Semua full-width stacked
- Daftar layanan 1 kolom

**Screenshot yang harus diambil:**
- Screenshot 11: Desktop (2 kolom)
- Screenshot 12: Tablet (1 kolom, stacked)
- Screenshot 13: Mobile (penuh, responsive)

---

### Bikin Video (Optional, Max 2 Menit)

**Struktur video yang bagus:**
1. **0-30 detik**: Tampilkan app loading, hero section jelas, countdown jalan
2. **30-60 detik**: Klik layanan berbeda, tampilkan log berubah, countdown mundur
3. **60-90 detik**: Klik tombol "404", tampilkan error banner, tapi data tetap ada
4. **90-120 detik**: Klik "Live" recovery, kembali normal

**Tips rekaman:**
- Gunakan screen recorder (OBS, ShareX, atau built-in DevTools)
- Lambatin pace-nya supaya jelas lihat transition
- Fokus ke countdown dan data change
- Total max 2 menit

---

---

## 📁 Struktur Folder

```
noccommandcenter-main/
├── src/
│   ├── app/
│   │   ├── app.component.ts           # Bagian controller utama
│   │   ├── app.component.html         # Template (tampilan)
│   │   ├── app.component.css          # Styling
│   │   ├── monitoring.service.ts      # Sumber data + polling
│   │   └── models.ts                  # Definisi tipe data
│   ├── main.ts                        # Bootstrap Angular
│   ├── index.html                     # HTML utama
│   └── styles.css                     # CSS global
├── angular.json                       # Konfigurasi Angular
├── tsconfig.json                      # Konfigurasi TypeScript
├── package.json                       # Dependencies
├── eslint.config.js                   # Aturan code quality
└── README.md                          # File ini
```

### File-File yang Dihapus (Sisa dari React)

Saat migrasi dari React ke Angular, ini yang dihapus:
- File React hooks (`src/hooks/use-mobile.tsx`)
- Komponen UI dari Shadcn (`src/components/ui/*.tsx`)
- Config Vite/TanStack
- Artefak build lama (`dist/`)

---

## 📦 Dependencies

**Yang Penting:**
- `@angular/core` — Framework utama
- `@angular/common` — Directive dan pipe standard
- `rxjs` — Buat reactive programming (polling, data stream)
- `zone.js` — Polyfill Angular

**Buat Development:**
- `@angular/cli` — Tools CLI
- `typescript@5.5.4` — Type checking (di-lock ke versi ini)
- `eslint` — Code quality checker
- `prettier` — Code formatter

---

## ✨ Fitur-Fitur Utama

| Fitur | Penjelasan |
|-------|-----------|
| **Live Update 15s** | Data refresh otomatis setiap 15 detik, countdown visual |
| **Error Resilience** | Data lama tetap tampil saat API error (404/500) |
| **High Glanceability** | Ringkasan tiles, progress bar, warna status — semuanya fokus biar mudah dibaca |
| **Responsive** | Desktop 2-kolom, tablet dan mobile auto-adjust |
| **Log Stream** | Detail log per-layanan, error handling contextual |
| **Error Simulation** | Tombol 404/500 buat test resilience |

---

## 🔍 Detail Teknis (Optional Reading)

### OnPush Change Detection
```typescript
// Hanya cek component kalau ada input change atau event
// Ini bikin performa lebih bagus
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush
})
```

### Memory Management
```typescript
// Auto-unsubscribe kalau component dihancurkan
timer(...).pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
```

### Error Handling Pattern
```typescript
// Di service level: tangkap error, emit, tapi simpan data lama
catchError((error) => {
  this.errorSubject.next(error);
  return of(this.servicesSubject.value);
})

// Di component level: tangkap log error, set error state
error: (error) => {
  this.logError = error;
}
```

---

## 📝 Versi & Status

**Versi**: 1.0  
**Tanggal**: 7 Mei 2026  
**Status**: Siap pakai ✅  
**Tech Stack**: Angular 18 + RxJS + TypeScript (No TanStack/React)

---

## 🎯 Checklist Testing

Copy-paste dan tandai saat sudah capture:

```
LIVE UPDATE:
- [ ] Screenshot 1: Hero section
- [ ] Screenshot 2: Countdown (8s atau 3s)
- [ ] Screenshot 3: Daftar layanan

ERROR 404:
- [ ] Screenshot 4: Error banner 404
- [ ] Screenshot 5: Log error 404
- [ ] Screenshot 6: Data tetap ada

ERROR 500:
- [ ] Screenshot 7: Error banner 500
- [ ] Screenshot 8: Message beda vs 404

RECOVERY:
- [ ] Screenshot 9: Kembali normal

INTERACTION:
- [ ] Screenshot 10: Layanan dipilih + log update

RESPONSIVE:
- [ ] Screenshot 11: Desktop (2-col)
- [ ] Screenshot 12: Tablet (1-col)
- [ ] Screenshot 13: Mobile (full stack)

VIDEO (Optional):
- [ ] Video 2 menit (struktur: intro → log → error → recovery)
```

---

**Butuh bantuan?** Cek file `src/app/monitoring.service.ts` untuk logic polling, atau `app.component.ts` untuk error handling.
