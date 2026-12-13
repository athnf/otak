# Isi kepala

Satu halaman, otak 3D, tujuh catatan. Privat, tanpa backend, tanpa analytics.

## Tes lokal

ES module tidak bisa dibuka lewat `file://`, jadi pakai server statis:

```
npx serve .
```

Lalu buka alamat yang muncul, biasanya `http://localhost:3000`.

## Deploy ke Vercel

Paling cepat lewat dashboard:

1. Buka vercel.com, Add New, Project.
2. Pilih tab upload atau drag folder `otak-cella` ini.
3. Deploy. Tidak ada build command, tidak ada output directory.
4. URL `nama-project.vercel.app` langsung jadi.

Lewat terminal:

```
npx vercel
```

Pilih folder ini sebagai root, biarkan pengaturan default.

## Privasi

Sudah dipasang tiga lapis:

- `<meta name="robots" content="noindex, nofollow, noarchive">` di `index.html`
- `robots.txt` dengan `Disallow: /`
- header `X-Robots-Tag` di `vercel.json`

Jangan hapus ketiganya kalau halaman ini tetap privat.

## Versi Three.js

Import map memakai `three@0.187.0` dari jsDelivr. Kalau versi dinaikkan, ganti kedua URL di `index.html` supaya tetap sama versi.

## Isi

Teks tiap bagian ada di `content.js`. Bentuk otak dan warna mesh ada di `brain.js`. Interaksi dan UI ada di `main.js`. Arah desain ada di `DESIGN.md`.
