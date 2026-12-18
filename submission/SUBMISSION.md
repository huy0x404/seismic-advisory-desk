# GenLayer Projects — submission fields

Everything below is ready to paste into the application form. Website, GitHub, contract, explorer and both finalized receipt transactions are filled in. The only remaining **[FILL]** is the optional demo video — leave that field blank if no recording is available.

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
Open https://seismic-advisory-desk.vercel.app. The Studio contract address `0x45AcB373F08f4C89c7006771E1fF641e36eCd0ac` is pinned in the first field; enter the USGS event ID us7000u6yx. Click "Read finalized advisory". Wait for the receipt panel; no wallet is needed for a read. Expect M5.9, tier moderate, reason "Meets the review threshold — advisory issued", status reviewed, origin 2026-12-18T07:06:48Z, and an "Official USGS event evidence" link pointing to the matching event ID. Then replace the ID with aka2026yyyrak and read again: expect M4.1, tier light, reason "Reviewed, but below the review threshold". The "On-chain policy" line must show M4.5, depth ceiling 700 km and "reviewed or manual". If the December events have aged out of the USGS feed, click "View archived sample" and confirm the panel states it is a labelled capture, not a live on-chain read.
```

**Optional second heading / instruction (write path)**

```
Heading: Write a new advisory
Instruction: Enter a currently reviewed USGS event ID from https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson, switch a browser wallet to GenLayer Studio / Studionet (chain 61999), click "Prepare test transaction", review the estimated fee (the app refuses anything above 0.2 test GEN), then approve in the wallet, click "Check finality", and re-read the receipt. The fee is a test deposit; no value is sent and no payout occurs.
```

---

## 06 · Review verification

**Expected verification outcome** *(visible only to owner and stewards)*

```
The steward sees the on-chain policy line "review at M4.5 · depth ceiling 700 km · only reviewed or manual events" from the pinned contract, proving the address is the deployed Intelligent Contract. Reading `us7000u6yx` returns a finalized receipt: magnitude 5.9, advisory tier moderate, status reviewed, reason advisory, review threshold M4.5, depth 104.467 km, origin 2026-12-18T07:06:48.000Z, last reviewed 2026-12-18T09:52:28.000Z, and a USGS event link. Reading `aka2026yyyrak` returns magnitude 4.1, tier light, reason informational_below_threshold, last reviewed 2026-12-18T10:18:41.000Z, with no new transaction. Entering automatic event `aka2026yzbjmi` produces no receipt ("No finalized receipt for this event") — a low-quality observation is not converted into a negative verdict. The result cannot be produced by the browser: it is returned by `readContract` on the deployed Intelligent Contract and confirmed by the two finalized writes linked as evidence. Pinned contract `0x45AcB373F08f4C89c7006771E1fF641e36eCd0ac`, deploy tx `0xa46db60e2ebd1ff3508ea15cbf698ed835bed67c11a0b82752a1b551a012c292`, Studio chain 61999; a mismatched address instead reports "Address did not return a Seismic Advisory Desk policy."
```

**Contract link 1 (optional)**

```
https://explorer-studio.genlayer.com/address/0x45AcB373F08f4C89c7006771E1fF641e36eCd0ac
```

**Contract link 2 (optional)**

```
https://explorer-studio.genlayer.com/tx/0xa46db60e2ebd1ff3508ea15cbf698ed835bed67c11a0b82752a1b551a012c292
```

---

## 07 · Project links

**Website · required**

```
https://seismic-advisory-desk.vercel.app
```

**GitHub**

```
https://github.com/huy0x404/seismic-advisory-desk
```

**Evidence & Supporting Information → GitHub Repository**

```
https://github.com/huy0x404/seismic-advisory-desk
```

Additional evidence links to add after the two sample writes are finalized, if the form allows more than one:

- Finalized advisory transaction (`us7000u6yx`, M5.9 / moderate / advisory): https://explorer-studio.genlayer.com/tx/0x912c25b016282e1fe24fda44dbc2590e82324fe4962ac5bbac43730d692ae756
- Finalized informational transaction (`aka2026yyyrak`, M4.1 / light / informational_below_threshold): https://explorer-studio.genlayer.com/tx/0x34f908f0b59d0250402981415329c73f9f78b045883694905a4db1de4e4ecd81
- Captured USGS feed used by the replay test: repository path `fixtures/usgs-all-day-2026-12-18.json`

---

## Before submitting

- [x] Deploy `contracts/seismic_advisory_desk.py` to Studio (chain 61999) with **no constructor arguments** — finalized at `0xa46db60e2ebd1ff3508ea15cbf698ed835bed67c11a0b82752a1b551a012c292`, contract `0x45AcB373F08f4C89c7006771E1fF641e36eCd0ac`. The earlier failed `{"args":[0,0]}` address is not used.
- [x] Pin `publishedAddress` in `web/app.js`, rebuild, and deploy the site to Vercel. Website and GitHub links are filled in.
- [x] Finalize the two sample writes and add both transaction links as evidence.
- [ ] Optional: record a demo video and replace the remaining demo **[FILL]**.
- [ ] Confirm the two sample event IDs still resolve in the live feed, or rely on the labelled archived samples.
- [ ] Record a short demo video if one is available; the field is optional.
