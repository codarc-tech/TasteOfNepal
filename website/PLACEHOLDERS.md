# PLACEHOLDERS.md — facts to collect from the owner

The website must not be delivered until every item below is either filled in `site.config.json` or consciously removed.
`node build.js` lists what is still open and warns **"Do NOT deliver while placeholders remain"**; `node build.js --strict` fails (exit code 2) if any are left.
Draft builds are automatically marked `noindex` and contain `dist/DRAFT-DO-NOT-DELIVER.txt`.

Rule: **never guess.** If the owner does not know yet, leave the placeholder (and don't deliver), or remove the item as described.

## 1. Must have (the site is not useful without these)

| # | What to ask | Where in `site.config.json` | Notes |
|---|---|---|---|
| 1 | **Phone number** for calls | `contact.phone` | e.g. `9800000000` or `061-xxxxxx`. A number printed on the product label in the photos reads **9705587555** — ask if this is the business number. Do not use it unconfirmed |
| 2 | **WhatsApp number** | `contact.whatsapp` | Digits with country code, no `+`: `977` + mobile, e.g. `9779800000000`. All "Ask on WhatsApp" buttons need it (until then they open WhatsApp without a recipient) |
| 3 | **Business email** | `contact.email` | Used for the Email button and mailto on the Wholesale page |
| 4 | **Final website address (domain)** | `site.url` | e.g. `https://www.tasteofnepal.com.np`. Needed for Google, sharing previews, sitemap |
| 5 | **Product pack size and price** (per product) | `products[...].packSize`, `.price` | Protein Laddu, Dried Neuro, Dry Fry Potato Chips. A price is visible on one label (MRP Rs 95.00) — ask which pack and whether it is current. If the owner does not want prices online, set `"price": ""` and the site shows "Contact us for price" |
| 6 | **Confirm product names** | `products[...].name` | "Protein Laddu" (file name says "Protine"), "Dried Neuro" (Nepali spelled निउरो — confirm), "Dry Fry Potato Chips". Are "Protein Laddu" and the label product "आमाको खुदो र तिलको हाते लड्डु" the same? |

## 2. Should have

| # | What to ask | Where | Notes |
|---|---|---|---|
| 7 | **Full street address** (tole / landmark / shop name) | `contact.address.street` (en + ne) | Only Pokhara-13, Kaski is verified. If the shop is open to customers, the exact place matters |
| 8 | **Google Maps pin** | `contact.map.embedUrl` (+ optional `directionsUrl`) | In Google Maps: find the exact place → Share → **Embed a map** → Copy HTML → paste the whole `<iframe…>` code. Until then a general Pokhara-13 map is shown |
| 9 | **Opening hours** | `contact.hours` (en + ne) | If there is no shop to visit, write e.g. "By phone and WhatsApp, 9 am – 6 pm" |
| 10 | **Social links** | `contact.social.facebook / instagram / tiktok / youtube` | Only the ones that exist. Delete the line (or leave the placeholder only while drafting) for ones they do not have. Unfilled links are simply hidden, but the build still lists them |
| 11 | **The owner's own story** | `about.ownerStory.text` (en + ne) | 2–4 short paragraphs: how it started, why, who it serves. Separate paragraphs with `\n\n`. Until filled, a dashed reminder box shows on draft builds. To drop the section set both to `""` |
| 12 | **Logo files** | `../images/logo.jpeg` | Only a JPEG of the black seal exists. Ask for the original vector/PNG (AI, SVG, PDF) for sharper results. Also confirm they are happy for the seal to be shown in green/cream on the site. The seal prints **"Estd. 2082"** — confirm it is correct (the site states no founding year in text) |
| 13 | **Wholesale terms** (optional) | `wholesale.terms.text` (en + ne) | Minimum order, delivery areas, payment terms. If not wanted, set both to `""` |

## 3. Photos

| # | What to ask | Notes |
|---|---|---|
| 14 | **Better product photos** | Clean photo on a plain background for each product, in daylight, 2000 px+ wide. Current photos are phone shots ≤1280 px |
| 15 | **Photos for Gundruk, noodles and red lentils** | They appear only on the poster. Once there are real photos + names + sizes + prices, set `"enabled": true` in the product entries |
| 16 | **Permission to show people** | Team / opening-day photos show faces (and children in one). Ask each person; turn on in `gallery` (`"enabled": true`) only with a yes |
| 17 | **Fix the poster** | It spells "**Test** of Nepal". Do not publish it until corrected |

## 4. Only if real (never invent)

| # | What | Where | Rule |
|---|---|---|---|
| 18 | **Certificates** (DFTQC, ISO, organic, etc.) | `site.certifications` | Add only after seeing the actual paper. The product label says "Local Natural Organic Products" — that is a label wording, **not** a certificate, so the site makes no organic claim |
| 19 | **Founding year / years of experience / awards / customer counts / reviews** | – | Not on the site. Add only with proof from the owner |
| 20 | **Tagline choice** | `site.tagline` | Active: "The taste of Nepal, packed with care". Options in `site.config.json` → `_tagline_OPTIONS`. "From Nepal's farms to your table" only if the owner confirms where produce is sourced |

## Quick check before delivery

1. `node build.js --strict` → must print "No placeholders left".
2. Click every WhatsApp / Call / Email / Directions button on your phone.
3. Read both languages once; ask the owner (or a Nepali speaker) to proof-read the Nepali.
4. Deploy (README.md) and open the live link on a phone.
