# Stage 8 - Settlement and evidence

- Status: **works** (not cosmetic).
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `land-auctions.ts` win branches, `src/farmbench/engine/scoring.ts#computeNav` (land bucket via `landMarketValueCents`), `src/farmbench/season/manifests.ts`.

## What works

- A sale win moves cash and adds a parcel whose `marketValueCents` enters the land NAV bucket; a rent win adds a lease and parcel with an annual rent that the Night lease pass charges. Both are auditable state changes, not notices.
- NAV cannot be inflated by a cheap win because the parcel mark is capped by the cash paid (`:593-600`).
- Manifests record the terminal state and score, so a fixed-seed season shows the auction outcome in persisted evidence.

## What is broken

No settlement defect. The reserve/unit documentation issues (stages 3-5) are observability problems: an agent can mis-derive a bid, but any accepted bid is settled correctly.

## Fix

See findings F52-1 and F52-2.
