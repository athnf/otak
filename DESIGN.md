# Isi Kepala

Situs privat satu halaman: peta otak 3D berisi tujuh catatan pribadi. Dibuat untuk Cella. Tanpa akun, tanpa backend, tanpa analytics.

## Arah

Lempeng anatomi yang dicetak di kertas hangat. Tenang, presisi, personal. Bukan neon, bukan hologram, bukan "AI product". Halaman ini harus terasa seperti halaman buku catatan tentang orang sungguhan, bukan landing page.

## Palet

| Token | Nilai | Pakai |
|---|---|---|
| `--bone` | `#EDE6D7` | latar, langit 3D |
| `--bone-2` | `#E7DECC` | panel |
| `--ink` | `#17150F` | teks, label |
| `--line` | `rgba(23,21,15,.24)` | garis rambut |
| `--accent` | `#C8462B` | Cella, fokus aktif |

Warna mesh: frontal `#DED4C0`, parietal `#D3C7B0`, temporal `#C8B89E`, oksipital `#BCAB8E`, cerebellum `#AB9B80`, batang otak `#99886E`, memori dalam `#B5765A`.

## Tipografi

- Sans sistem (Helvetica/Arial) untuk display dan isi. Bobot 500, tracking `-0.05em`, huruf kecil.
- Mono sistem untuk label, indeks, tombol: 10 sampai 11px, uppercase, tracking `.13em`.
- Tanpa font eksternal, tanpa font display impor.

## Struktur

Canvas penuh, UI di sudut, satu drawer kanan. Tidak ada hero bertumpuk, tidak ada kartu, tidak ada bento, tidak ada footer empat kolom.

## Gerak

- Terbang kamera 950ms, cubic-out.
- Napas objek 0.35% tiap 9 detik.
- Auto-rotate 0.42, berhenti saat disentuh, lanjut setelah 2.8 detik diam.
- Label fade 180ms.
- `prefers-reduced-motion` mematikan terbang kamera dan napas.

## Keputusan dan alasannya

- **Grain 4%**: meniru tekstur kertas atlas anatomi, menyatukan render 3D dengan tipografi cetak.
- **Tanpa grid latar**: grid hanya akan terbaca sebagai default teknis. Struktur sudah dibawa oleh bentuk otak.
- **Bayangan kontak saja**: satu-satunya elevasi adalah objek 3D di atas kertas. Panel dan tombol duduk datar.
- **Satu aksen**: hanya untuk Cella dan status fokus. Tidak dipakai di tombol, garis, atau latar.
- **Sudut tajam**: bahasa cetak, bukan aplikasi.
- **Tanpa glass, gradien, glow, emoji, ikon stok**: tidak ada di identitas ini.

## Suara tulisan

Indonesia datar, huruf kecil untuk label. Catatan pendek dan spesifik. Tanpa metrik karangan, tanpa klaim, tanpa "powered by". Kalimat kedua menjelaskan hal nyata.

## Batas anti-slop

Dilarang muncul: gradien ungu/biru, glassmorphism, radius pill, shadow lembut di semua elemen, glow, grid latar, bento, badge kapsul, emoji, ikon sparkle, angka palsu, empat kolom footer, animasi fade-up di setiap elemen.

Delivery Gate dijalankan sebelum deploy.
