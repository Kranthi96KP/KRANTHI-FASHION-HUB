# KRANTHI FASHION HUB — Complete Beginner Guide (Simple English & తెలుగు)

Welcome **Kranthi Kumar**! This guide explains every folder, command, and concept in simple **English** and **Telugu (తెలుగు)** so you understand 100% of how your e-commerce platform works and how to upload it to your GitHub (`Kranthi96KP/kranthi-fashion-hub`).

---

## 1. Folder Structure Explained (ఫోల్డర్ నిర్మాణం)

- **`server.ts`**  
  - **English**: The backend Express server. It handles product search, customer login, admin authentication, atomic inventory stock locking, GST invoice totals, Razorpay test sessions, CSV import/export, and Gemini AI endpoints.  
  - **తెలుగు**: ఇది మీ వెబ్‌సైట్ యొక్క ప్రధాన బ్యాకెండ్ సర్వర్. ప్రోడక్ట్స్ సెర్చ్, లాగిన్, ఆర్డర్లు, స్టాక్ అప్‌డేట్, GST బిల్లు, మరియు Gemini AI ఫీచర్లు అన్నీ దీని ద్వారా సురక్షితంగా నడుస్తాయి.

- **`src/server/seedCatalog.ts`**  
  - **English**: Creates 1,050+ realistic demo fashion products across all 16 categories (Dharamavaram Sarees, Bandhgalas, Shirts, Jackets, Footwear, Watches, etc.).  
  - **తెలుగు**: ధర్మవరం పట్టు చీరలు, షర్టులు, జాకెట్లు, వాచీలు, షూస్ వంటి 16 కేటగిరీలలో 1,050+ డెమో ప్రోడక్ట్స్‌ను ఆటోమేటిక్‌గా తయారు చేస్తుంది.

- **`src/server/store.ts`**  
  - **English**: Saves your store data safely to `.data/kranthi-hub-db.json` and uses a write-lock (`withWriteLock`) so two customers cannot buy the last 1 item at the same time (zero overselling).  
  - **తెలుగు**: స్టోర్ డేటాను భద్రంగా సేవ్ చేస్తుంది మరియు ఒకేసారి ఇద్దరు కస్టమర్లు చివరి ప్రోడక్ట్‌ను కొనుగోలు చేయకుండా స్టాక్‌ను లాక్ చేస్తుంది.

- **`src/server/auth.ts`**  
  - **English**: Encrypts passwords using Node `crypto.scryptSync` with random salts and signs session tokens using HMAC-SHA256. Never stores plain passwords.  
  - **తెలుగు**: కస్టమర్లు మరియు అడ్మిన్ పాస్‌వర్డ్‌లను ఎన్‌క్రిప్ట్ చేసి సురక్షితమైన టోకెన్‌లను ఇస్తుంది.

- **`src/server/gemini.ts`**  
  - **English**: Connects to Google's `@google/genai` SDK (`gemini-4-hydrogen`) strictly on the server so your `GEMINI_API_KEY` stays hidden from browsers. Powers AI Stylist, Shopping Chat, Virtual Try-On, and AI Product Descriptions.  
  - **తెలుగు**: మీ `GEMINI_API_KEY` ని గోప్యంగా ఉంచుతూ సర్వర్ నుండే AI ఫ్యాషన్ స్టైలిస్ట్, చాట్ అసిస్టెంట్ మరియు వర్చువల్ ట్రై-ఆన్ ఫీచర్లను నడుపుతుంది.

- **`src/components/*`**  
  - **English**: Modular React UI screens (`CatalogExplorer`, `ProductDetailModal`, `AIStylistStudio`, `VirtualTryOnStudio`, `CartCheckoutDrawer`, `AccountAndTrackingView`, `AdminDashboard`).  
  - **తెలుగు**: వెబ్‌సైట్‌లో కనిపించే ప్రతి భాగం (కేటలాగ్, AI స్టైలిస్ట్, ట్రై-ఆన్, షాపింగ్ బ్యాగ్, చెక్అవుట్, అడ్మిన్ డాష్‌బోర్డ్) విడివిడిగా క్లీన్‌గా రాయబడ్డాయి.

---

## 2. Important Terminal Commands (ముఖ్యమైన కమాండ్స్)

```bash
# Install all npm packages (అన్ని ప్యాకేజీలను ఇన్‌స్టాల్ చేయడానికి)
npm install

# Run full-stack app locally on http://localhost:3000 (లోకల్‌గా యాప్ రన్ చేయడానికి)
npm run dev

# Check TypeScript types for zero errors (టైప్‌స్క్రిప్ట్ ఎర్రర్స్ చెక్ చేయడానికి)
npm run lint

# Build production bundle (ప్రొడక్షన్ బిల్డ్ తయారు చేయడానికి)
npm run build
```

---

## 3. Pushing Safely to GitHub (`https://github.com/Kranthi96KP`)

1. Create a new public repository named **`kranthi-fashion-hub`** on GitHub under your account **`Kranthi96KP`**.
2. Verify `.env` is ignored in `.gitignore` (never upload secret API keys!).
3. Run these commands in your project folder:

```bash
git init
git add .
git status   # Confirm .env is NOT listed!
git commit -m "Build KRANTHI FASHION HUB full-stack luxury e-commerce with AI Stylist"
git branch -M main
git remote add origin https://github.com/Kranthi96KP/kranthi-fashion-hub.git
git push -u origin main
```

**తెలుగు సూచన**: గిట్‌హబ్‌కు కోడ్ అప్‌లోడ్ చేసే ముందు `git status` చెక్ చేసి `.env` ఫైల్ లిస్ట్‌లో లేదని నిర్ధారించుకోండి. `.env.example` మాత్రమే అప్‌లోడ్ అవుతుంది, మీ సీక్రెట్ కీస్ సురక్షితంగా ఉంటాయి.
