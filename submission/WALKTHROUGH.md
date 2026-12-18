# Steward walkthrough

Estimated time: 2 minutes. No wallet is needed for steps 1–3.

## Before you start

The app pins the deployed Studio (Studionet, chain 61999) address `0x45AcB373F08f4C89c7006771E1fF641e36eCd0ac`. Studio can reset; if the pinned address is gone, use a local preview with `?contract=0x…` pointing at a fresh full-consensus deployment. The contract takes **no constructor arguments** — the M4.5 / 700 km policy is compiled in.

## Step 1 — Read the advisory

1. Open the live site.
2. Confirm the pinned contract address in **Studio contract address**.
3. Confirm the event ID is `us7000u6yx` and click **Read finalized advisory**.

If no `assess` write has been finalized yet, the panel says "No finalized advisory recorded yet" — that is the correct state, not a failure. The values below are what appears after a write is finalized. The archived sample buttons show the same labelled capture offline.

Expected after a finalized write:

| Field | Value |
| --- | --- |
| Headline | `M 5.9 · moderate` |
| Decision | Meets the review threshold — advisory issued |
| Magnitude scale | `mww` |
| Review threshold | `M 4.5` |
| USGS status | `reviewed` |
| Hypocentral depth | `104.467 km` |
| Tsunami flag | Not set |
| Origin (UTC) | `2026-12-18T07:06:48.000Z` |
| Last reviewed (UTC) | `2026-12-18T09:52:28.000Z` |
| Evidence link | USGS event page for `us7000u6yx` |

The policy line must read: `On-chain policy: review at M 4.5 · depth ceiling 700 km · only reviewed or manual events.`

## Step 2 — Read the informational case

Replace the event ID with `aka2026yyyrak` and read again. Expected: `M 4.1 · light`, decision `Reviewed, but below the review threshold`, depth `10 km`, status `reviewed`, origin `2026-12-18T08:28:38.000Z`. This proves a successful, finalized observation is not the same thing as eligibility — no new transaction is sent.

## Step 3 — Check the negative path

Enter `aka2026yzbjmi` (an `automatic` USGS event) and click **Prepare test transaction**. The app refuses to write and reports the contract rejection. No advisory is stored: reading the event returns `No finalized receipt for this event.` This checks that a low-quality observation is not silently converted into a negative verdict.

## Step 4 — Archived capture fallback

The USGS all-day feed keeps only the most recent day. If the December events have aged out, click **View archived sample** or **View archived sample 2**. The badge must say `Archived capture from 18 Dec 2026 — not a live on-chain read.` These values are from the finalized 18 December 2026 run and are recorded in `web/evidence.js`; they are for walkthroughs only, not proof of current chain state.

## Step 5 — Verify the source

Open <https://earthquake.usgs.gov/earthquakes/eventpage/us7000u6yx> and confirm magnitude, status, place and origin time match the receipt. The consensus source line in the app names the exact feed URL the contract fetches.

## What would indicate a problem

- The headline is computed in the browser before the read completes — it must only appear after `readContract` returns.
- The policy line reports a threshold other than M4.5 or a different source URL — wrong contract.
- A receipt appears for an automatic or non-earthquake event — contract validation has been bypassed.
- An archived sample is presented without the "not a live on-chain read" note — misleading evidence.

## Reproducing locally

```sh
npm ci && npm test && npm run dev
py -3 -m pip install -r requirements.txt
$env:GENVM_VERSION='v0.6.0-rc19'
$env:SEISMIC_LIVE_FEED=(Resolve-Path 'fixtures/usgs-all-day-2026-12-18.json').Path
py -3 -m pytest -q
```

Expected: 3 frontend tests and 27 contract tests pass, including the replay of the captured official feed.
