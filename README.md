# Kantor AI Sosmed Assistant

Kantor 3D berisi lima karyawan AI yang mengurus konten media sosial dari ide sampai siap posting. Aplikasi ini berjalan di komputer kamu sendiri dan dibuka lewat browser.

| Karyawan | Tugas |
|---|---|
| Rina | Mencari ide konten |
| Sari | Menulis naskah |
| Bayu | Membuat storyboard video, voiceover, dan MP4 (Remotion) |
| Dimas | Membuat carousel gambar |
| Maya | Menulis caption, hashtag, dan strategi posting |

## Fitur

- **Kantor 3D**: karyawan berjalan, bekerja, ngopi, makan, dan ngobrol. Status kerjanya terlihat langsung.
- **Mode kerja**:
  - **Semua tim**: satu brief dikerjakan berurutan, dari ide ke naskah, lalu video, gambar, dan marketing dikerjakan bersamaan.
  - **Per karyawan**: kirim tugas ke satu orang.
- **Banyak penyedia AI**: Claude (Anthropic), Google Gemini, OpenAI, OpenRouter, Groq, Ollama (lokal), atau server yang kompatibel dengan OpenAI. Penyedia aktif bisa diganti dari dropdown **Otak AI**.
- **Video**:
  - Voiceover dari Gemini TTS, direkam per adegan supaya sinkron dengan gambar.
  - Subtitle.
  - Media per adegan dari upload, stok Pexels, atau gambar AI (berbayar).
  - Render MP4 berukuran 1080x1920.
- **Carousel**: foto per slide dari upload, Pexels, atau gambar AI, lalu unduh sebagai PNG.
- **Halaman Hasil**: riwayat semua pekerjaan, saring per karyawan, salin, unduh `.md`, dan hapus.
- **Jadwal**: catatan rencana posting. Posting otomatis belum tersedia.
- **Login**: password pemilik, sesi aman, dan batas percobaan login.

## Kebutuhan

- [Node.js](https://nodejs.org) versi 20 atau lebih baru
- Minimal satu API key penyedia AI, atau Ollama yang berjalan di komputer kamu
- Opsional:
  - API key Google Gemini, untuk voiceover dan gambar AI
  - API key [Pexels](https://www.pexels.com/api/) (gratis), untuk foto dan video stok

## Instalasi

```bash
git clone https://github.com/zulfaeuis1326/kantor-ai-sosmed-assistant.git
cd kantor-ai-sosmed-assistant
npm install
```

## Menjalankan

```bash
npm run dev
```

Buka **http://127.0.0.1:3000** di browser.

Untuk pemakaian harian yang lebih cepat, jalankan versi produksi:

```bash
npm run build
npm start
```

## Langkah pertama

1. **Buat password.** Saat pertama dibuka, aplikasi meminta kamu membuat password minimal 10 karakter. Password ini dipakai setiap kali masuk.
2. **Isi API key.** Buka menu **Pengaturan**, pilih penyedia, tempel API key, pilih model, lalu klik **Simpan dan pakai**.
   - Gemini: buat key gratis di [Google AI Studio](https://aistudio.google.com/apikey).
   - Claude: buat key di [Anthropic Console](https://console.anthropic.com). Penggunaannya berbayar.
3. **Opsional: isi key Pexels** di bagian **Kunci media** di halaman Pengaturan.
4. **Mulai kerja.** Buka **Kantor**, tulis brief di panel kanan, lalu klik **Kerjakan semua tim**.

## Cara pakai singkat

- **Kerjakan semua tim**: tulis brief, misalnya *promo kopi susu gula aren untuk mahasiswa, TikTok 30 detik*. Progres tiap tahap muncul di panel kanan. Klik nama karyawan untuk melihat hasilnya.
- **Per karyawan**: klik salah satu karyawan, tulis tugas, lalu kirim. Hasil teks bisa diteruskan ke karyawan berikutnya.
- **Video**:
  1. Buka hasil Bayu.
  2. Pilih suara, lalu klik **Buat voiceover**.
  3. Tambah media di tiap adegan dengan tombol **+ media**.
  4. Klik **Render MP4**, lalu **Unduh MP4**.
- **Carousel**: buka hasil Dimas, klik **Tambah foto** di tiap slide, lalu **Unduh PNG**.
- **Zoom kantor**: tahan **Ctrl** sambil scroll, atau pakai tombol − / + / Pusatkan.

## Data dan keamanan

- Semua data tersimpan di folder `data/` di komputer kamu:
  - `settings.json`: API key
  - `auth.json` dan `sessions.json`: login
  - `history.json`: riwayat hasil
  - `media/`: suara, foto, dan video
- Folder `data/` **tidak ikut ter-upload ke GitHub** karena sudah ada di `.gitignore`. Jangan menghapus baris itu.
- API key tidak pernah dikirim ke browser.
- Server hanya bisa diakses dari komputer ini (`127.0.0.1`).
- Jangan menjalankan server dengan `-H 0.0.0.0` tanpa HTTPS, karena aplikasi jadi bisa dibuka orang lain di jaringan yang sama.

**Lupa password?** Hapus `data/auth.json` dan `data/sessions.json`, lalu buka aplikasi lagi untuk membuat password baru. API key dan riwayat tidak ikut terhapus.

## Masalah umum

| Masalah | Solusi |
|---|---|
| Error "model not found" atau "no longer available" | Buka Pengaturan, lalu pilih model lain dari daftar. Untuk Gemini, aplikasi mencoba berpindah ke model pengganti secara otomatis. |
| Voiceover berhenti dengan pesan "Batas kuota" | Kuota gratis Gemini per menit habis. Aplikasi menunggu lalu melanjutkan sendiri. |
| Gambar AI ditolak (429) | Fitur ini berbayar. Aktifkan billing di Google AI Studio. |
| Render MP4 pertama lama | Render pertama mengunduh Chrome Headless (sekitar 100 MB). Render berikutnya lebih cepat. |
| Terkunci setelah salah password | Tunggu 15 menit, atau restart server. |

## Teknologi

Next.js 15, React 19, three.js, dan Remotion 4.
