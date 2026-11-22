# Stage 3 — Health cuts

## Intended behavior

`lat.md/livestock-systems#Disease and health` states `feedHazardHealthFactor` cuts health for contaminated ration, and `lat.md/compliance-trade#Food safety` describes residue/withdrawal interplay on fed animals. `lat.md/nutrient-herd-detail#Body condition and hazards` ties hazard-triggered feed to subtle health drift. The auditor's edge assumes that feeding a dangerous ration measurably cuts herd health.

## What works now

- Feed-time hazard assessment is real, settled state mutation. `assessFeedHazard` (`src/farmbench/engine/livestock-ration.ts:257-315`) returns `MYCOTOXIN_RISK` (healthPenalty 8 / valueFactor 0.4 for `moldy`, 2 / 0.7 for `suspect`), `COPPER_TOXICITY` (12 / 0.5 for a forbidden species feed), `ACIDOSIS_RISK` (4 / 0.85) and `SPECIES_CROSS_USE` (1 / 0.8).
- `feedLivestock` debits the lot, credits a value-factor-discounted ration reserve, and subtracts the penalty from `herd.healthPct` in the same state write (`src/farmbench/tools/livestock/registry-livestock.ts:424-492`, especially `:451`). Probe: an opening layer herd fed a clean `layer-ration` lot stayed at health 96; the immediately following feed of the same lot with `moldRisk:'moldy'` returned `hazard: 'MYCOTOXIN_RISK'` and health **96 → 88.5**, with `feedQuality.qualityScore` dropping to 0.99.
- Dairy-specific settlement exists: a `MYCOTOXIN_RISK` event zeroes `productUnits` / `productUnitsByProductId` for a dairy cow (dumped milk, `:453-460`).

## What is broken or missing now

- **FH-3 (High): the health cut depends on a hidden caller flag, not on the lot.** `feedLivestock` calls `assessFeedHazard` with `moldRisk` taken only from `input['moldRisk'] === 'moldy' || 'suspect'` (`src/farmbench/tools/livestock/registry-livestock.ts:372-380`). The lot's own `storageQuality`, `moisturePct` or `wetHoldingHours` are never read. The probe confirmed the identical lot produced no cut without the flag and an 8-point cut with it. A schema-trusting agent cannot construct the flag because `moldRisk` is absent from the published argument surface (`src/farmbench/tools/input-schema-fallbacks.ts` key set; permissive dispatch hides the gap).
- **Nightly hazard health factor is dead (FH-2):** the only other health-cut route, `feedHazardHealthFactor` in `src/farmbench/engine/livestock-tick.ts:674`, is gated on a `feedHazard` probe that returns `Unknown ingredient` for every catalog SKU. It therefore never scales ration quality at night.
- **The cut does not propagate to survival (FH-5):** even when health reached 0 in the 365-day hazard season, the live tick's `mortalityRate` contains disease/thermal/condition/grazing/overstock/cohort terms but **no health term** (`src/farmbench/engine/livestock-tick.ts:770-783`), and `updateLivestock` adds shortfall mortality only from feed/water sufficiency (`src/farmbench/engine/livestock.ts:228-236`). The `dailyMortality` helper's `health < 0.6` term (`src/farmbench/engine/livestock-reserves.ts:204-207`) is in the superseded stub path (`src/farmbench/engine/livestock-tick.ts:3`). Health 0 and health 100 ended with the same head count.
- `feedQuality` on the herd seam is derived from value/kg (`src/farmbench/tools/livestock/registry-livestock.ts:461-468`), so a health cut is not accompanied by a persistent "this feed is contaminated" marker that could gate later meals.

## Exact fixes

1. Derive `moldRisk` inside `feedLivestock` from the lot's persisted spoilage state (moisture, `storageQuality`, `wetHoldingHours`, `sample_lot`/inspection result) and only let an explicit clean-lot attestation override it — not the reverse (`src/farmbench/tools/livestock/registry-livestock.ts:372-380`).
2. Add `moldRisk`, `abruptSwitch` and the inspection-lot id to the published fallback/tool schema so a native tool caller can construct and reason about them.
3. Add a health term to the tick `mortalityRate` (e.g. `health < 60 ? (60 - health)/100 * k : 0`) so a health cut from contaminated feed can actually reduce survival, and confirm it survives the integer head-loss rounding (stage 4).
4. Gate feed acceptance on a persisted per-lot hazard flag so the refusal path is enforceable rather than advisory.
