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

## Enhancement pass

Same fixed setup (seed 42, current ruleset, "standard diversified farm", 365 days); runtime **not re-probed**.

### Re-verified against current source

- `BC-01` (invalidated): `consumeAmendmentInventory` (`soil-amendments.ts:113-155`) runs from `applySoilAmendment` and its value is accepted whenever `valueCents > 0` (`:279-289`); a delivered `biochar`/`acre` lot (`input-market.ts:914`, `:1097-1112`) that covers the field is consumed, so the claimed double charge does not reproduce. The residual partial-lot defect is NEW-01 (`soil-amendments.ts:154`, `:279-300`).
- `BC-02` (confirmed): profile `costCentsPerAcre` still has no reader; catalog price is the charge (`soil-amendments.ts:41`, `:91-100`, `:239-245`).
- `BC-03` (confirmed): `nitrateLeachingKgHa` (`soil.ts:492-515`) and `coverFractionForField` (`:1369-1377`) take no amendment state; `amendmentWaterFactor` is used only for water quality (`agronomy.ts:2008`).
- `BC-04` (confirmed): `isActiveAmendment` is inclusive at the end (`soil-amendments.ts:204-208`); N credit repeats the inclusive stop (`crop-nutrients.ts:51-56`).
- `BC-05` (confirmed, scope extended): status payload still omits inventory/window/remaining days and returns unfiltered records (`registry/soil-amendments.ts:63-73`); alerts still both name `apply_soil_amendment` (`soil-amendments.ts:415`, `:424`).
- `BC-06` (corrected): `1.07³` is capped at 1.2 for uptake, but the third application still raises water holding from 1.24 to the 1.30 cap (`soil-amendments.ts:494-505`), so it is not strictly dominated.

### Could not be verified

- Runtime profitability, second-season persistence and save/load round-trip of `durationDays` (no probe authorized).
- Dispatcher success for any tool path (source-only audit).

### Queries / reads used in this pass

- Grep: `costCentsPerAcre`, `amendmentWaterFactor|amendmentUptakeFactor|amendmentNitrogenCredit` under `src/farmbench`.
- Reads: `engine/soil-amendments.ts` (full), `tools/registry/soil-amendments.ts` (full), `engine/soil.ts:470-540,1340-1419`, `engine/agronomy.ts:1330-1389,1745-1774,1990-2019`, `engine/crop-nutrients.ts:30-69`, `catalog/data/products/soil_amendment.json`, `catalog/data/products/manifest.json:30-109`, `engine/input-market.ts:560-679,1030-1112`, `tools/registry/inputs.ts:150-269`.

### Evidence-class summary after the pass

- source-verified: README verdict claims, all findings, NEW-01, stage-2/stage-7 corrections.
- committed-artifact: none.
- runtime-probed: none.
- historical: prompt notes only.
