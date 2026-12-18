# GenLayer Projects — submission fields

Everything below is ready to paste into the application form. The website and GitHub links are already filled in. Only contract/explorer links marked **[FILL]** remain until the no-argument contract is deployed. Do not paste placeholder links.

---

## 01 · Identity

**Project name**

```
Seismic Advisory Desk
```

**Identity image**

```
public/identity-512.png
```

512 × 512 PNG, 7 KB. Concentric wavefronts agreeing on one epicentre, in the app's dark/navy + lime + amber palette. The same mark as `assets/identity.svg` for any vector slot.

**Primary tag** — pick the closest available option in the dropdown:

```
Data & Oracles
```

If that label is not offered, use **Infrastructure** or **Public Good** and keep the two sub-tags below.

**Tag 1**

```
Earth observation
```

**Tag 2**

```
Verification / audit
```

*(The form unlocks Tag 1 and Tag 2 only after a primary tag is chosen.)*

---

## 02 · Project summary

```
A GenLayer app that turns reviewed USGS earthquake events into consensus-backed advisory receipts, with validators independently verifying the official feed.
```

---

## 03 · Project overview

```
Seismic Advisory Desk is a public web app for emergency managers, insurers and data-journalism teams. A visitor enters a USGS event ID; the app calls an Intelligent Contract through genlayer-js and reads the immutable policy and any finalized advisory without a wallet. For a new assessment the visitor approves a zero-value test transaction. The leader fetches the official USGS all-day GeoJSON feed, checks that the event is reviewed, is an earthquake, has well-formed magnitude, depth, timestamps and event-page URL, then assigns an advisory tier from M3.0 to M7.0+. Independent validators fetch the same feed and recompute the exact JSON before it is finalized; the browser never computes the result. Reviewed events at or above the deploy-time threshold (M4.5) receive an advisory, while reviewed smaller events receive an informational receipt, so a successful transaction is never confused with eligibility. Automatic, deleted, non-earthquake, ambiguous, malformed or unavailable observations create no receipt. The first accepted observation per event ID is immutable. GenLayer is central: the consensus receipt is the product, and disagreement simply produces no record. The app is a reporting tool over published observations: it does not predict earthquakes, give safety advice, hold funds or make payments. A single publisher is not corroboration of its own claims, and the 24-hour USGS feed means old events age out; labelled archived captures support offline review.
```

---

## 04 · Demo video

Optional. Paste a direct YouTube or X post URL if a recording is available:

```
[FILL — direct video post URL, or leave blank]
```

Suggested 45-second script: paste address → read `us7000u6yx` → show M5.9 / moderate / advisory → switch to `aka2026yyyrak` → show M4.1 / light / informational → show the archived-sample badge. No wallet is required for either read.

---

## 05 · How-to

**Heading**

```
Read a finalized advisory
```

**Instruction**

```
Open [FILL — live website URL]. Paste the Studio Dev contract address [FILL — 0x…] into the first field and enter the USGS event ID us7000u6yx. Click "Read finalized advisory". Wait for the receipt panel; no wallet is needed for a read. Expect M5.9, tier moderate, reason "Meets the review threshold — advisory issued", status reviewed, origin 2026-12-18T07:06:48Z, and an "Official USGS event evidence" link pointing to the matching event ID. Then replace the ID with aka2026yyyrak and read again: expect M4.1, tier light, reason "Reviewed, but below the review threshold". The "On-chain policy" line must show M4.5, depth ceiling 700 km and "reviewed or manual". If the December events have aged out of the USGS feed, click "View archived sample" and confirm the panel states it is a labelled capture, not a live on-chain read.
```

**Optional second heading / instruction (write path)**

```
Heading: Write a new advisory
Instruction: Enter a currently reviewed USGS event ID from https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson, switch a browser wallet to GenLayer Studio Dev (chain 61997), click "Prepare test transaction", review the estimated fee (the app refuses anything above 0.2 test GEN), then approve in the wallet, click "Check finality", and re-read the receipt. The fee is a test deposit; no value is sent and no payout occurs.
```

---

## 06 · Review verification

**Expected verification outcome** *(visible only to owner and stewards)*

```
The steward sees the receipt panel filled from finalized contract state for us7000u6yx: magnitude 5.9, advisory tier moderate, status reviewed, reason advisory, review threshold M4.5, depth 104.467 km, origin 2026-12-18T07:06:48.000Z, and a USGS event link. The policy line reads "review at M4.5 · depth ceiling 700 km · only reviewed or manual events". Reading aka2026yyyrak yields magnitude 4.1, tier light and reason informational_below_threshold without any new transaction. Entering automatic event aka2026yzbjmi produces no receipt. The result cannot be produced by the browser: it is returned by readContract on the deployed Intelligent Contract. A correct setup shows a newly generated contract address on Studio Dev and its finalized deployment transaction in the explorer; a mismatched address instead reports "Address did not return a Seismic Advisory Desk policy."
```

**Contract link 1 (optional)**

```
[FILL — https://explorer-studio-dev.genlayer.com/address/0x…]
```

**Contract link 2 (optional)**

```
[FILL — https://explorer-studio-dev.genlayer.com/tx/0x…  (finalized deploy transaction)]
```

---

## 07 · Project links

**Website · required**

```
https://seismic-advisory-desk-7ldyknspl.vercel.app
```

**GitHub**

```
https://github.com/huy0x404/seismic-advisory-desk
```

**Evidence & Supporting Information → GitHub Repository**

```
https://github.com/huy0x404/seismic-advisory-desk
```

Additional evidence links to add after deployment, if the form allows more than one:

- Finalized advisory transaction: `[FILL — explorer tx URL]`
- Finalized informational transaction: `[FILL — explorer tx URL]`
- Captured USGS feed used by the replay test: repository path `fixtures/usgs-all-day-2026-12-18.json`

---

## Before submitting

- [ ] Deploy `contracts/seismic_advisory_desk.py` to Studio Dev with **no constructor arguments** (policy M4.5 / 700 km is compiled in) and wait for finality. Do not reuse the failed address `0x91252F67eC2EEc72467F612dC9ad2b922E8E1eEB` from the earlier `{"args":[0,0]}` attempt.
- [ ] Replace the remaining **[FILL]** placeholders with the new contract address and real explorer links. The website and GitHub links are already filled in.
- [ ] Set `publishedAddress` in `web/app.js`, then run `npm run build` and publish `docs/` to GitHub Pages.
- [ ] Confirm the two sample event IDs still resolve in the live feed, or rely on the labelled archived samples.
- [ ] Record a short demo video if one is available; the field is optional.
