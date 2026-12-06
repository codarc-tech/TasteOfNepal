# IMAGE-PLAN.md — Taste Of Nepal photos

Source folder: `../images/` (23 files; the folder is called `images`, not `image`). I opened and looked at every file.
Originals are **never modified**. All web copies are made by `node tools/optimize-images.js` into `website/images/`.

## Overall findings (read first)

* **All photos are phone / WhatsApp pictures, max 1280 px wide.** They are fine for cards and a gallery but not "premium studio" quality. Nothing is sharp enough for a 1920 px hero, and I did **not** up-scale (that only makes files bigger and blurrier). The hero uses the best close-up at its real size (1200 px wide).
* **Phone watermark** ("vivo V25e" + date, bottom-left) is on 7 photos. I cropped it off on the web copies (a few pixels from the bottom).
* **Logo:** `logo.jpeg` is the company seal (black on white, "Estd. 2082", Pokhara, Kaski). It is used as the logo. I made a transparent deep-green version for the header and a cream version for the dark footer, plus favicons and the social-share image (`tools/make-brand-assets.js`). A better, vector/transparent logo from the owner would be nicer (see PLACEHOLDERS.md).
* **Not used by default** (kept in `images/` but not shipped to `dist/`): photos with identifiable people/children, other brands' logos and alcohol cartons, a government document, and the poster with a spelling mistake. Details below.
* **Optimised files are not smaller than the originals.** The originals are already heavily compressed WhatsApp copies, so re-saving at JPEG quality 70 gives about the same size (everything is still under 300 KB). I used quality 70, not 80, because 80 made files bigger than the originals. The real gains are the crop, the metadata strip, the 600 px thumbnails and the correct `width`/`height` (no layout shift).

## Photo by photo

| File | Shows | Quality | Suggested use | Problem |
|---|---|---|---|---|
| `logo.jpeg` | Round seal: mountain, plant in two hands, "Estd. 2082", "Pokhara, Kaski", company name around the ring | Sharp, 1256×1050, black on white | Header, footer, hero badge, favicon, social image | Shows **"Estd. 2082"** (Nepali year). Not stated anywhere else → I wrote **no founding year** in text; confirm with owner. Black/white only, so the site colours come from the poster/photos |
| `protineLaddu.jpeg` | Close-up of seeded protein laddu on a steel plate | Good, 1280×577 | **Hero**, Protein Laddu card, gallery | Phone watermark (cropped) |
| `OurProductProtineLaddu.jpeg` | Four steel plates of rolled laddu | OK, slightly cluttered background | Protein Laddu 2nd photo, gallery | Watermark (cropped); black glasses case top-right |
| `MakingOfProtineladdu.jpeg` | Plates of nuts, dry fruits and grains (cashew, almond, walnut, makhana, sabudana) for laddu | Good | Home About teaser, gallery | Watermark (cropped) |
| `DriedNeuro.jpeg` | Dried neuro (fiddlehead fern) in a bag | OK, dark | Dried Neuro card, gallery | – |
| `NeuroBeforeDrying.jpeg` | Fresh neuro shoots on a bamboo tray with a knife | Good, vertical 577×1280 (small) | About page, Neuro 2nd photo, gallery | Small (577 px wide); fine at tile sizes |
| `DryFryPatatoChips2.jpeg` | Plate of thin potato chips with chilli flakes | Good | Chips card, gallery | Watermark (cropped) |
| `DryFryPotatoChips.jpeg` | Same chips, seen from above | Good, vertical 577 px wide | Chips 2nd photo, gallery | Watermark (cropped); granite counter and tongs at top |
| `PackedProduct.jpeg` | Rows of sealed laddu pouches with the Taste Of Nepal label | Medium, vertical 720×1280, labels small | Wholesale page, gallery ("Packed and labelled") | Label prints an **MRP price** and a **phone number** (see below) |
| `healthyLaddu.jpeg` | Close-up of one pouch label | Readable, blurry edges | **Off** (optional) | Label shows **MRP Rs 95.00**, batch, MFD date, a phone number, Reg. No. → would contradict "Contact us for price" |
| `UsingLocalAndNaturalIndredients.jpeg` | Three white ash gourds on a table | Weak: tilted, cluttered (shoe, biscuits jar), blurry | **Off** (optional, small only) | Poor composition |
| `OurServicesPoster.jpeg` | Green poster: "Taste of Nepal", Nepali slogan, photos of Gundruk, noodles, red lentils | Sharp, 1238×1280 | **Off** | **Spells "Test of Nepal"** (typo in the big title!); mixed English/Nepali text; the Gundruk pack shows another brand's logo. Do not publish until the poster is fixed |
| `MakingOfProtineLaddu2.jpeg` | Woman at a kitchen table with laddu trays | Good | **Off** (very good "process" photo) | Identifiable face; watermark (cropped). Turn on with the person's OK |
| `ProtineLadduPacked.jpeg` | Woman holding a jar of foil-wrapped laddu | Good | **Off** | Identifiable face; **other brand** ("Nimbu Pani" bottles) in the background |
| `PackedLaddu.jpeg` | Bag of five laddu on a desk | Poor | **Off** | Cluttered office, other brands' bags and boxes behind |
| `FoodProcessingPlantSetupDay.jpeg` | Four people with sealing / cutting machines and the company banner | Good | **Off** (nice for About: shows modern packing machines) | Identifiable faces (one person on crutches); needs consent |
| `openingDay.jpeg` | Selfie group at the shop opening with machines and banner | Good | **Off** | Identifiable faces |
| `OpeningDayPooja.jpeg` | Tika / puja ceremony with two **children** | Fair | **Never public** | Identifiable children |
| `PANRegristationDay.jpeg` | Group holding a PAN registration paper | Good | **Never public** | Faces + a government document |
| `ProductandpackagingChecking.jpeg` | Two people checking jars in an office | Medium, dark | **Off** | Faces; **alcohol brands** (Old Durbar, Tuborg) and other brands' cartons |
| `TON-Group.jpeg` | Four people, indoor selfie | Medium | **Off** | Faces; no product or brand value |
| `TeamMeeting2.jpeg` | Four people at a café table | Fair | **Off** | Faces, café branding |
| `teamMeeting.jpeg` | Three people signing papers at a café | Fair | **Off** | Faces, **another business's phone numbers** on its signboard |

"Off" photos still have optimised copies in `website/images/`. To use one, set `"enabled": true` on its entry in `site.config.json` (gallery section) after reading the problem column.

## Things printed on the packaging in the photos (for the owner to confirm — NOT used on the site)

* Product label (`healthyLaddu.jpeg`, `PackedProduct.jpeg`): Nepali name "आमाको खुदो र तिलको हाते लड्डु", **MRP Rs 95.00**, "N.W. 21 PCS", "Best Before 9 Month", "Regd. No: 259536/077/080", "Local Natural Organic Products", and a number that reads **9705587555**.
* None of these were copied into the website as facts. The phone number is only a **candidate** — ask whether it is the business number. "Organic" is a label claim; the site makes **no organic claim** and shows no certificate.

## Product list derived from the photos

| Product (named from file name) | Category | Photos used |
|---|---|---|
| Protein Laddu ("Protine Laddu" in the file name; spelled "Protein") | Laddu | protineLaddu, OurProductProtineLaddu |
| Dried Neuro (fiddlehead fern) | Dried vegetables | DriedNeuro, NeuroBeforeDrying |
| Dry Fry Potato Chips | Chips & snacks | DryFryPatatoChips2, DryFryPotatoChips |

Gundruk, noodles and red lentils appear **only as small pictures on the poster** (no clean photo), so they are in the config as `"enabled": false` products, not shown. Pack size and price are placeholders for every product (a price is visible on one label, but I never copy prices from pictures).

## Size report (original → web copy)

Generated by the optimiser; also saved in `images/optimize-report.md`.

| Original file | Original size | Optimised (web) | Result |
|---|---|---|---|
| protineLaddu.jpeg | 1280x577, 132 KB | 1200x483 182 KB + 600x241 60 KB | watermark cropped; under 300 KB |
| OurProductProtineLaddu.jpeg | 1280x577, 146 KB | 1200x483 196 KB + 600x241 59 KB | watermark cropped |
| MakingOfProtineladdu.jpeg | 1280x577, 122 KB | 1200x483 166 KB + 600x241 53 KB | watermark cropped |
| DriedNeuro.jpeg | 1280x577, 115 KB | 1200x541 173 KB + 600x270 58 KB | ok |
| NeuroBeforeDrying.jpeg | 577x1280, 124 KB | 577x1280 187 KB | ok (not up-scaled) |
| DryFryPatatoChips2.jpeg | 1280x577, 84 KB | 1200x483 116 KB + 600x241 40 KB | watermark cropped |
| DryFryPotatoChips.jpeg | 577x1280, 108 KB | 577x1205 152 KB | watermark cropped |
| PackedProduct.jpeg | 720x1280, 106 KB | 720x1280 153 KB + 600x1066 132 KB | ok |
| healthyLaddu.jpeg | 720x1280, 73 KB | 720x1280 104 KB + 600x1066 100 KB | ok |
| UsingLocalAndNaturalIndredients.jpeg | 1280x577, 73 KB | 1200x541 113 KB + 600x270 39 KB | ok |
| OurServicesPoster.jpeg | 1238x1280, 153 KB | 1200x1240 232 KB + 600x620 85 KB | ok |
| MakingOfProtineLaddu2.jpeg | 1280x577, 99 KB | 1200x483 131 KB + 600x241 43 KB | watermark cropped |
| ProtineLadduPacked.jpeg | 1280x720, 122 KB | 1200x675 186 KB + 600x337 57 KB | ok |
| PackedLaddu.jpeg | 720x1280, 67 KB | 720x1280 97 KB + 600x1066 91 KB | ok |
| FoodProcessingPlantSetupDay.jpeg | 1280x960, 247 KB | 1200x900 285 KB (q60) + 600x450 103 KB | ok |
| openingDay.jpeg | 1280x960, 186 KB | 1200x900 281 KB + 600x450 93 KB | ok |
| OpeningDayPooja.jpeg | 577x1280, 72 KB | 577x1205 101 KB | watermark cropped |
| PANRegristationDay.jpeg | 1280x960, 256 KB | 1200x900 295 KB (q60) + 600x450 116 KB | ok |
| ProductandpackagingChecking.jpeg | 1280x960, 122 KB | 1200x900 187 KB + 600x450 64 KB | ok |
| TON-Group.jpeg | 1280x960, 147 KB | 1200x900 222 KB + 600x450 72 KB | ok |
| TeamMeeting2.jpeg | 577x1280, 91 KB | 577x1280 136 KB | ok |
| teamMeeting.jpeg | 1280x577, 126 KB | 1200x541 185 KB + 600x270 58 KB | ok |

Every file is under 300 KB, JPEG, metadata stripped, aspect ratio kept, nothing up-scaled. Only the photos the site really uses are copied into `dist/` (8 photos, ~1.6 MB with thumbnails).
