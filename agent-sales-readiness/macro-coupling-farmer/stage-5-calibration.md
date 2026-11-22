# Stage 5 — Calibration

The prompt's calibration question is whether `FSA_CALIBRATED_REFERENCE_CENTS` supplies a calibrated baseline that the coupling builds on. The constant is real, calibrated, and live — but in the **FSA ARC/PLC payment domain**, not in the input-coupling path. The coupling's denominator is the engine's hard-coded provisional market profile. This is a documented-intent-versus-implementation mismatch, not a dead constant.

## What works

- `FSA_CALIBRATED_REFERENCE_CENTS` (`src/farmbench/engine/calibrated-finance.ts:219-224`) is a concrete 2026 reference table: corn `442`, soybean `1071`, winter_wheat `635`, oats `240` cents/bu. It is not a placeholder. [[lat.md/information-programs]]
- It has a genuine production caller: `src/farmbench/engine/fsa.ts:3` imports it, and `fsaPaymentReadout` (`:49`) uses `FSA_CALIBRATED_REFERENCE_CENTS[crop]` as `referenceCentsPerUnit` (`:67-72`), falling back to `FSA_PLC_REFERENCE_CENTS` and then `0`. The same readout blends in the live spot price via `marketPrice(state.market ?? createMarketState(), crop)` (`:73`) and the calibrated payment netting via `fsaNetPaymentCents` (`:4`). The constant therefore reaches a real, settled program calculation. [[lat.md/information-programs]]
- The market profile that *is* used by the coupling is at least structurally validated: `createMarketState` rejects non-positive/non-integer base prices (`markets.ts:198-205`) and `assertStateInvariants` checks every profile base (`src/farmbench/engine/state/invariants.ts:1026-1030`).

## What is broken or missing for an AI agent

- **F-03 — the calibrated baseline does not feed the coupling.** `input-market.ts` never imports `calibrated-finance.ts`; its base is `marketRef.priceProfiles?.['corn']?.basePriceCents` (`input-market.ts:622`), which `createMarketState` seeds from the hard-coded `DEFAULT_PRICE_PROFILES` (`markets.ts:196`). A corn reference of, say, 500¢ is measured against an uncalibrated profile base, so the `commodityMovePct` the agent sees is an internally consistent but externally unanchored number.
- **F-03 — catalog provenance is bypassed.** [[lat.md/catalog-domains]] declares catalogs the data contract for every price, yet the market base bypasses `loadMarketCatalog` and the beta table is explicitly "provisional" (`input-market.ts:28-35`) with low-confidence source rows (e.g. `fertilizer.json:12-15`). [[lat.md/validity#Calibration and performance]] describes calibration bands for other domains; no band covers beta pass-through.
- An agent cannot tell from the tool surface that the "base" behind `commodityMovePct` is provisional: the result reports the move and price but not the base or its source (`input-market.ts:833-838`).

## How to fix

1. Decide and document the intended anchor: either (a) drive `commodityReferenceMovePct`'s `profileBaseCents` from the calibrated reference (`FSA_CALIBRATED_REFERENCE_CENTS.corn`) when the benchmark is corn, or (b) keep the market profile base but add an explicit `baseSource: 'provisional-market-profile'` field to `order_input` result data and to Observation so the agent is not misled.
2. Add a calibration band for the four input indices under `src/farmbench/validity/calibration.ts` (`CALIBRATION_BANDS` / `evaluateCalibrationBand`, [[lat.md/validity#Calibration and performance]]) pegged to a published source, and route the beta table through `PROVISIONAL_REGISTER` / `SOURCE_REGISTER` ([[lat.md/catalog-domains#Registers and realism data]]).
3. Echo `referenceCents`, `baseCents` and `baseSource` alongside `commodityMovePct` so the move is auditable at the tool boundary.

## Evidence

`calibrated-finance.ts:219-224`; `fsa.ts:3-5,49,67-73`; `input-market.ts:28-35,616-628,833-838`; `markets.ts:196,198-205`. Runtime seeded probe unavailable (environment EIO), see folder README.
