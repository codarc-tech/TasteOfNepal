# Your website — simple guide for the owner

Your website is a small set of files. It has **no database and no login**, so nobody can hack a password and nothing "expires".
Costs: **hosting is free. Only the domain name (the web address) must be renewed once a year.** Please renew it on time, or the website address stops working.

Your website has two languages: English and नेपाली. Every page has a button at the top to switch.

## What you can change yourself

Ask your web person (CODARC) to change it for you, or do it like this:

1. Open the file **`site.config.json`** in a plain text editor (Notepad / TextEdit / VS Code). Not Word.
2. Find the thing you want to change (use Ctrl+F / Cmd+F and search).
3. Change only the text **between the quote marks** `" "`.
4. Save the file.
5. Run the build (your web person can do this): `node build.js`. Then upload the `dist` folder again.

### Change a phone number
Search for `"phone"`. Write the new number inside the quotes, e.g. `"phone": "061-520000"`.
For the WhatsApp number search `"whatsapp"`. Write it with **977** in front and **no + sign, no spaces**: `"whatsapp": "9779812345678"`.

### Change a price or pack size
Search for the product name, e.g. `Protein Laddu`. Below it you will see `"packSize"` and `"price"`. Write for example `"price": "Rs 250"`.
If you do not want to show a price, write `"price": ""` — the website then says "Contact us for price".

### Add or change a photo
Send the new photo to your web person. They add it, and it is made small and fast automatically. Please send **clear, bright photos, wide, at least 1600 pixels**, and ask people **before** their face is shown.

### Change opening hours, address, email, Facebook / Instagram link
Search for `"hours"`, `"street"`, `"email"`, `"facebook"`, `"instagram"`. Write English in the `"en"` line and Nepali in the `"ne"` line. **Always change both languages.**

### Write your own story (About page)
Search for `"ownerStory"`. Write 2–4 short paragraphs in English and in Nepali. Write only true things.

## What NOT to touch

* Do **not** delete any quote mark `"`, comma `,` or bracket `{ } [ ]`. One missing comma stops the build. (The build will tell you the line number — nothing is broken, just fix the comma.)
* Do **not** change words with `[[PLACEHOLDER` until you have the real information. Replace the whole thing, including the `[[ ]]`.
* Do **not** edit files inside the `dist` folder by hand — the next build erases your changes. Always change `site.config.json`.
* Do **not** write things that are not true on the website: no certificates (organic, ISO…), no "since 20xx", no awards, no customer numbers, no reviews, unless you have the real paper or proof.
* Do **not** put your bank, citizenship, share or PAN details anywhere on the website.
* Do **not** delete the `images`, `src`, `lib` or `brand` folders.

## Orders and messages

Customers contact you by **WhatsApp, phone or email** (buttons on every page). There is no shopping cart and no order form, so there is nothing to log in to. Check your WhatsApp and email regularly.

## When something looks wrong

1. Take a screenshot.
2. Send it to your web person with a line about what you expected.
3. Do not edit the other files to "fix" it.

Website by CODARC — https://codarc.com.np
