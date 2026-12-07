# Verification — biochar

## Fixed evidence setup

- Seed: `42`
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: `365` days
- Runtime behaviour: **not re-probed** (no harness/bun/dispatcher probe authorized or run)

## What was verified (source-verified)

- `biochar` exists in the engine profile table with 730-day persistence and in the product catalog at 9,800¢/acre.
- The public charge path reads the catalog price, not the caller or the profile constant.
- `apply_soil_amendment` persists a dated record, posts one ledger entry, enforces the window, the record cap, idempotency, the over-application penalty and the cash gate.
- Uptake, water-holding and N-credit helpers are called by live agronomy paths, not just the status tool.
- Expiry/over-application alerts are wired into `buildObservation`.
- State invariants validate amendment count, id, day bounds and the 730-day stamp.

## What could not be verified

- End-to-end inventory-consuming application: the path does not exist for the public tool.
- Runtime profitability of a 365-day biochar cycle and second-season persistence: not probed.
- Whether `durationDays` survives persistence round-trips in every format: the invariant accepts it, but no save/load was executed.

## Queries / reads used

- `grep "apply_soil_amendment|applySoilAmendment|order_input|purchase_input"`
- `grep "amendmentUptakeFactor|amendmentWaterFactor|amendmentNitrogenCredit|amendmentAlerts"`
- `grep "amendment"` in `engine/state/invariants.ts`; read `invariants-extra.ts:460-490`
- Reads: `engine/soil-amendments.ts`, `tools/registry/soil-amendments.ts`, `engine/input-market.ts:560-1100`, `catalog/products.ts`, `catalog/data/products/soil_amendment.json`, `engine/agronomy.ts:1352-1376,1740-2010`, `engine/crop-nutrients.ts:30-59`, `engine/soil.ts:480-515,1360-1412`.

## Evidence-class summary

- source-verified: all findings and stage claims.
- committed-artifact: none.
- runtime-probed: none.
- historical: prompt "current implementation notes", cross-checked and where stale so marked (F-03 window gate now present; `coverFractionForField`/`nitrateLeachingKgHa` do not read amendments).
