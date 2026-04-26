# SafeQB

SafeQB - kiberxavfsizlik bo'yicha xavfsiz simulyatsiya va SOC analitika demo loyihasi.
Loyiha faqat ta'lim va demo maqsadida ishlaydi: real hujum, ekspluatatsiya, brute-force, SQL injection bajarish yoki ma'lumot o'g'irlashni amalga oshirmaydi.

## Hackathon topshirish uchun linklar

- Code Repository (public GitHub/GitLab): `[Bu yerga repo linkini qo'shing]`
- Pitch Deck (Google Slides, view-only): `[Bu yerga Slides linkini qo'shing]`
- Demo Video (max 3 daqiqa, YouTube unlisted yoki Loom): `[Bu yerga video linkini qo'shing]`

## Jamoa a'zolari

Azizbek Najimov
Sardorbek Jumayev
Mirzakarim Uralov
Xolmurodov Mironshoh


## Texnologiyalar steki

- `Next.js 15`
- `React 19`
- `TypeScript`
- `Tailwind CSS`
- `Recharts`
- `Node.js` + `npm`

## Loyiha modullari

1. Public Bank Website: `/bank`
2. Attack Simulator: `/simulator`
3. SafeQB SOC Admin Panel: `/soc`
4. Bank Admin Panel: `/bank/admin`
5. Log Analyzer: `/soc/log-analyzer`

## Connected demo flow

1. `/bank` sahifasini oching (fake bank sayti demo).
2. Ikkinchi tabda `/soc`ni oching.
3. Uchinchi tabda `/simulator`ni oching.
4. `Data Exfiltration` yoki `Combined Attack` ssenariysini tanlang.
5. Simulyatsiyani ishga tushiring.
6. Simulator bank demo API endpointlariga xavfsiz HTTP-ga o'xshash so'rovlar yuboradi.
7. Bank API loglar yaratadi.
8. SOC panel loglarni real vaqtga yaqin rejimda o'qiydi.
9. SOC attacker IP, attack type, severity, timeline, request count va stolen bytes ko'rsatkichlarini aniqlaydi.
10. `Block IP` amali orqali IP bloklanadi.
11. Keyingi so'rovlar `403` javob oladi.
12. SOC hisobotini PDF ko'rinishida eksport qilish mumkin.

## O'rnatish va ishga tushirish

### Talablar

- `Node.js 18.18+` (tavsiya: `Node.js 20 LTS`)
- `npm 9+`

### Lokal ishga tushirish

```bash
git clone <repo-link>
cd <project-folder>
npm install
npm run dev
```

Brauzerda oching: `http://localhost:3000`

### Production build

```bash
npm run build
npm run start
```

### Lint

```bash
npm run lint
```

## Asosiy route'lar

- `/` - asosiy kirish sahifasi
- `/bank` - SQB uslubidagi bank demo sayti
- `/bank/admin` - bank tomoni admin panel
- `/simulator` - xavfsiz traffic simulyatori
- `/soc` - SOC dashboard
- `/soc/attack-chain` - hujum zanjiri ko'rinishi
- `/soc/live-events` - live telemetry
- `/soc/incident-details` - incident tafsilotlari
- `/soc/report` - SOC report
- `/soc/log-analyzer` - Nginx log upload analyzer

## API route'lar

- `GET /api/activity`
- `POST /api/activity`
- `DELETE /api/activity`
- `POST /api/analyze-log`
- `GET /api/bank/accounts-list`
- `GET /api/bank/clients-export`
- `GET /api/bank/customer-search`
- `POST /api/bank/login`
- `GET /api/bank/transactions-export`
- `GET /api/block-ip`
- `POST /api/block-ip`
- `GET /api/blocked-ips`
- `DELETE /api/blocked-ips`
- `DELETE /api/blocked-ips/:ip`
- `POST /api/demo/seed`
- `GET /api/events`
- `POST /api/events`
- `DELETE /api/events`
- `GET /api/events/stream`
- `GET /api/incidents`
- `DELETE /api/incidents`
- `POST /api/reset-dashboard`
- `GET /api/website-incidents`
- `GET /api/website-logs`
- `DELETE /api/website-logs`

## Papkalar tuzilmasi

- `app/` - sahifalar va API route'lar
- `components/` - UI komponentlar
- `lib/` - biznes mantiq, parserlar, store'lar
- `data/` - demo JSON ma'lumotlar
- `types/` - TypeScript tiplari

## Xavfsizlik bayonoti

SafeQB simulyatori faqat shu loyiha ichidagi demo endpointlarga sintetik payload label'lari bilan murojaat qiladi.
Bank demo sahifasi faqat fake summary qaytaradi va SOC faqat generatsiya qilingan loglarni tahlil qiladi.

## Litsenziya

Agar loyiha hackathon uchun yopiq ishlatilsa, `All rights reserved` sifatida qoldiring.
Agar ochiq tarqatmoqchi bo'lsangiz, mos litsenziya (masalan, MIT) qo'shishingiz tavsiya etiladi.
