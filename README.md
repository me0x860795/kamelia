# Kamelia — Site Aniversar 🌸

Site găzduit pe **Cloudflare Pages** cu **Pages Functions** și **Cloudflare D1** (`/api/wishes`, `/api/admin`, `/api/reactions`, `/api/photos`).

## 1. Albume foto automate
- Orice poză existentă sau adăugată în folderul `images/` apare automat pe site.
- Pentru a organiza pozele pe **albume tematice**, pune-le direct în subfolderele dorite din `images/`:
  - `images/aniversari/` → *Aniversări & Tort*
  - `images/sarbatori/` → *Sărbători & Iarnă*
  - `images/natura/` → *Copilărie & Natură*
  - Orice subfolder nou (ex. `images/vacanta-vara/`) creează automat un nou tab de album!
- Dacă adaugi poze direct în `images/`, ele apar automat în *Toate* și în *Momente noi*.

## 2. Confirmarea comentariilor (`/admin`)
- Comentariile noi intră în așteptare (`approved = 0`) și nu devin publice până nu le confirmi din panoul **`/admin`** (`https://kamelia.md/admin`).
- **Setare parolă admin (o singură dată în Cloudflare Dashboard):**
  1. Mergi la **Workers & Pages → kamelia → Settings → Environment variables**.
  2. Adaugă variabila **`ADMIN_SECRET`** cu parola dorită de tine (Production) și salvează.
  3. Baza de date D1 adaugă automat coloanele `approved`, `likes` și tabelul `photo_likes` la prima accesare, păstrând toate felicitările vechi vizibile.
