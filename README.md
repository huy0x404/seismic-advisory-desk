# Seismic Advisory Desk

[![Built on GenLayer](https://img.shields.io/badge/built%20on-GenLayer-9ce6b0)](https://genlayer.com/)

**[Live demo](https://seismic-advisory-desk.vercel.app)** · **[Source](https://github.com/huy0x404/seismic-advisory-desk)**

A GenLayer app for emergency managers, insurers and data-journalism teams. It turns a **reviewed USGS earthquake event** into a durable, reproducible advisory receipt whose decision is made by GenLayer consensus, not by the browser.

- The browser calls the Intelligent Contract through `genlayer-js`. Reading the policy and finalized receipts needs no wallet.
- For a new assessment, the app checks the wallet chain, estimates the test fee, and asks the user to approve a zero-value write.
- The GenLayer leader fetches the official USGS all-day GeoJSON feed, verifies the event and computes the advisory tier. Validators independently fetch the same feed and recompute the exact same JSON before finalizing it.
- Only reviewed earthquakes with well-formed measurements are recorded. Automatic, deleted, non-earthquake, ambiguous, malformed or unavailable observations do **not** create a receipt — they are not silently converted into a negative verdict.
- The first accepted observation per event ID is immutable; later provider corrections never rewrite it.

This is a reporting tool over published observations. It does not predict earthquakes, issue safety instructions, hold funds, or make payments.

## Why GenLayer is central

The application result *is* the consensus receipt. There is no client-side fallback that computes the tier: if validators disagree, nothing is stored. `gl.nondet.web.get` fetches data that is intentionally outside chain state, and `gl.vm.run_nondet` forces every validator to re-derive the canonical JSON from the live source. The web app only renders what the finalized contract returns.

## Decision policy

Deployed with `review_mag10 = 45` (review at **M4.5**) and `maximum_depth_km = 700`.

| Magnitude | Advisory tier |
| --- | --- |
| below M3.0 | minimal |
| M3.0–M4.4 | light |
| M4.5–M5.9 | moderate |
| M6.0–M6.9 | strong |
| M7.0 and above | major |

A reviewed earthquake at or above the review threshold produces `reason: "advisory"`. A reviewed earthquake below it still produces a receipt, with `reason: "informational_below_threshold"`. A set USGS tsunami flag is preserved as `tsunami_review: true` and labelled for manual verification; the app does not interpret it. Status must be `reviewed` or `manual`, event type must be `earthquake`, the event page URL must belong to the event ID, depth and magnitude must be finite and within bounds, and timestamps must be consistent.

Source: <https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson> (USGS, public, no key). The feed retains only the most recent day, so archived event IDs eventually stop resolving. Offline samples are labelled as captures and never presented as live reads.

## Reviewer walkthrough

1. Open the live page (the Studio address is pinned), and press **Read finalized advisory** for `us7000u6yx`. No wallet is needed. Expect M5.9, tier **moderate**, reason **advisory**, status reviewed, and the USGS event link.
2. Enter `aka2026yyyrak` and read again. Expect M4.1, tier **light**, reason **informational_below_threshold** — the transaction succeeds but the event does not meet the demo policy.
3. Enter `aka2026yzbjmi` (an automatic event) and press **Prepare test transaction**. Expect the contract to refuse a receipt; no advisory is written.
4. Use **View archived sample** if the 18 December events have aged out of the USGS feed. The badge states clearly that this is a capture, not a live read.

See [submission/WALKTHROUGH.md](submission/WALKTHROUGH.md) for the version sent to stewards.

## Run and test

```sh
npm ci
npm test
npm run dev
npm run build          # writes the GitHub Pages site into docs/
```

On Windows use `py -3` in place of `python3.12` below.

```sh
python3.12 -m pip install -r requirements.txt
GENVM_VERSION=v0.6.0-rc19 python3.12 -m pytest -q
```

To replay the captured official feed instead of synthetic fixtures:

```sh
# PowerShell
$env:SEISMIC_LIVE_FEED=(Resolve-Path 'fixtures/usgs-all-day-2026-12-18.json').Path
py -3 -m pytest -q
```

The contract suite covers tier boundaries, immutable receipts, informational receipts, tsunami flags, malformed and non-final evidence, missing/ambiguous/duplicate records, feed outages, and validator checks that reject an invented tier or changed measurements while ignoring display-only fields.

Local preview accepts `?contract=0x…`. The public build pins the deployed address once it exists.

## Deploy

Deploy `contracts/seismic_advisory_desk.py` to **GenLayer Studio / Studionet (chain 61999)** with full consensus and **no constructor arguments**. The policy is compiled into the contract: review threshold M4.5 (`REVIEW_MAG10 = 45`) and depth ceiling 700 km (`MAX_DEPTH_KM = 700`). Leave every constructor field empty — there is nothing to fill in. There are no constructor funds and no dependency files.

This version intentionally removed the configurable constructor after an earlier deploy was accepted with calldata `DgRhcmdzFQEB` (`{"args":[0,0]}`), which reverted with `ValueError: Review magnitude must be between M2.0 and M9.0`. The failed address `0x91252F67eC2EEc72467F612dC9ad2b922E8E1eEB` must not be used in the app or the submission. With no arguments, that failure mode is impossible.

After finalization, copy the contract address into:

- `web/app.js` → `publishedAddress`
- `README.md` → verification table
- `submission/SUBMISSION.md` → verification field and contract link

Then run `npm run build` to regenerate `docs/`.

## Verification status

| Check | Status |
| --- | --- |
| Intelligent Contract tests | 27 passed (26 synthetic + 1 captured-feed replay) |
| Frontend unit tests | 3 passed |
| Production build | passed |
| Studio deployment (chain 61999) | [finalized](https://explorer-studio.genlayer.com/tx/0xa46db60e2ebd1ff3508ea15cbf698ed835bed67c11a0b82752a1b551a012c292) · contract `0x45AcB373F08f4C89c7006771E1fF641e36eCd0ac` |
| On-chain policy read | verified: M4.5 / 700 km / official USGS feed |
| Finalized live receipts | 2 finalized: [advisory](https://explorer-studio.genlayer.com/tx/0x912c25b016282e1fe24fda44dbc2590e82324fe4962ac5bbac43730d692ae756) and [informational](https://explorer-studio.genlayer.com/tx/0x34f908f0b59d0250402981415329c73f9f78b045883694905a4db1de4e4ecd81) |

Deployment: [contract](https://explorer-studio.genlayer.com/address/0x45AcB373F08f4C89c7006771E1fF641e36eCd0ac) · [finalized deploy transaction](https://explorer-studio.genlayer.com/tx/0xa46db60e2ebd1ff3508ea15cbf698ed835bed67c11a0b82752a1b551a012c292). Both writes were approved in a browser wallet on Studio (61999), returned value 0 GEN, and are verified by `node scripts/verify-live.mjs`. The live `reviewed_at` of `aka2026yyyrak` (`10:18:41Z`) is newer than the archived capture because USGS revised the record before the write; the first accepted observation is immutable.

## Repository layout

```
contracts/    Intelligent Contract (py-genlayer)
web/          genlayer-js client, model validation, archived captures, styling
tests/        Direct Mode contract tests and Node frontend tests
submission/   Ready-to-paste GenLayer Projects application fields
fixtures/     Dated capture of the official USGS feed for replay tests
scripts/      Regenerates the 512x512 identity image
public/       Static assets copied into the built site
docs/         Generated GitHub Pages site (npm run build)
```

## Scope and caveats

A single authoritative publisher is not corroboration of its own claims. Magnitude and status can be revised by USGS; the first accepted observation is kept by design. The demo threshold, depth ceiling and tier bands are illustrative policy parameters, not safety guidance. Studio fees are test GEN; the app never holds or transfers funds.
