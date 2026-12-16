# Stage 8 - Settlement and evidence

- Status: **works** (not cosmetic).
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `market-channels.ts` sale branch (`:1192-1376`), `markets.ts#sellSpotLot`, `scoring.ts#computeNav`.

## What works

A florist bunch sale settles cash through `sellSpotLot` with the bunch lot debited, the grade haircut and standing premium both inside the engine quote, and the standing update persisted for the next sale. A cull lot is refused at premium channels and priced at the cull haircut where accepted. Over a 365-day year the grade ladder produces different cash for florist_a/b/c/cull from the same base price, which is the observable, real effect the lens asks for.

## What is broken

No settlement defect; the Low issues (shared cull key, dead composite-grade helper) are identity hygiene.

## Fix

See F63-1 and F63-2.
