# Kamelia — Site Aniversar 🌸

Site static găzduit pe **Cloudflare Pages** cu **Pages Functions** (`/api/wishes` pe Cloudflare D1 și `/api/photos` pentru albumul foto automat).

## Cum adaugi poze noi automat în album
1. Pune orice fotografie nouă (`.jpg`, `.jpeg`, `.png`, `.webp`, `.avif`) în folderul `images/` (de exemplu `vacanta-la-mare.jpg` sau `kamelia-06.jpg`).
2. După upload/push pe GitHub, fotografia apare **automat** pe site, fără să modifici `index.html` sau codul JavaScript.
   - Titlul pozei se generează automat din numele fișierului (ex: `vacanta-la-mare.jpg` → *„Vacanta la mare”*).
   - Dacă dorești un titlu personalizat sau o încadrare specifică, poți edita opțional `images/photos.json`.
   - Workflow-ul `.github/workflows/update-photos.yml` actualizează automat `images/photos.json` la fiecare modificare în `images/`, iar funcția `functions/api/photos.js` detectează dinamic și imaginile noi din repository.
