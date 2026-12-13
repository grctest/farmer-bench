# Findings and fixes — sugar beet

Severity: Critical/High/Medium/Low per the shared consequence contract. Evidence: **SV**
source-verified, **CA** committed-artifact, **H** historical.

## Resolved since prior audit

Prior run: `prompt_results/consequences/crops/sugar-beet/`.

- No prior finding was proven resolved by a new symbol in this pass. The prior material claims
  (sugar/tare grading, clamp decay, value factor) are re-verified as still present. Historical
  only; no old audit text is used as current proof.

## Findings (severity-ranked)

### SB-1 (High) — Mandatory post-sugar-beet plow is bypassable through the default zoned planting path

- Location: `src/farmbench/tools/registry-work-order-planting.ts:772-786` routes zoned fields to
  `createZonedPlantingWorkOrder` (`:1738`); `PLOW_REQUIRED` is only in the whole-field path
  (`:1409-1430`). `run-config.ts#SPATIAL_DEFAULTS` enables zones and opening zones exist on every
  field.
- Evidence: **SV**.
- Caller chain: `plant_field` → zoned branch → `planPlantFanout`/`plantZone`; settlement later
  applies `crop-completion.ts:1000` `plowPenaltyFactor` 0.85.
- Before/after: follower stand is created while `plowRequiredNext` is still true.
- Ledger/NAV: saves the till cost; can lose yield.
- Fix: enforce the same plow predicate in `createZonedPlantingWorkOrder` and the zone-commit path.
- Positive regression: zoned planting after a sugar-beet harvest returns `PLOW_REQUIRED`; after a
  completed till it books.
- Negative regression: the whole-field path still returns `PLOW_REQUIRED` and 0.85 is not
  reachable from the public surface.

### SB-2 (Medium) — Root storage grants `protected` clamp status for free

- Location: `src/farmbench/tools/registry/storage.ts:2841-2847` (`clampCondition` defaults to
  `'protected'`; `frostProtection: true` also maps to it), persisted at `:3043,3072`; multipliers
  `crop-quality.ts:266-273`; paid path `storage.ts:283-345` (`PROTECT_CLAMP_COST_CENTS` 1,200).
- Evidence: **SV**.
- Effect: an agent that never mentions frost protection gets the protected multiplier (1.0). Warm
  (1.8×), wet (2.4×) and frozen (3×) decay only occur if the agent volunteers them, so the
  "clamp failure" class is opt-in. The paid `protect_clamp` then only buys +0.1 storability; its
  protection label is already free.
- Fix: derive `clampCondition` from persisted structure/temperature state instead of a caller
  string; default to `warm`/`wet` when no readings exist, and let `protect_clamp` be the only
  writer of `protected`.
- Positive regression: `store_root_crop` with no frost argument does not yield `protected`;
  `protect_clamp` does, once, at 1,200¢.
- Negative regression: a lot stored with recorded 2 °C cellar readings gets frost protection
  without a second charge.

### SB-3 (Medium) — A value factor above 1 can never lift cash

- Location: `src/farmbench/engine/market-sale-paths.ts:674-701` (payable is
  `min(settledValue, gradeAdjustedMarket)` unless `stateDerivedValueFactor === true` at `:682-686`);
  `settledValueFactor` is never persisted on a lot: read sites
  `tools/registry/markets-specialty.ts:1288-1294`, `markets-tool-sell-spot.ts:639-645`,
  `logistics.ts:1767-1772`, `engine/markets.ts:891-893`; `harvest.ts#harvestToInventory` does not
  write it.
- Evidence: **SV**.
- Effect: `sugarBeetValueFactorForMeasuredQuality` up to 1.2 is clipped to the grade-adjusted
  market quote; the inline comment claiming sugar beet may raise payable is wrong. No cash mint,
  but the documented upside is not implemented.
- Fix: persist `settledValueFactor` (and its provenance) on the lot at harvest, or remove the
  unreachable branch and the comment and cap the published factor at 1.
- Positive regression: a US No.1 lot with factor 1.15 and a signed contract settles above the
  base quote but at or below 1.2×.
- Negative regression: a caller-supplied factor cannot exceed the quote; a sample lot never gets
  the uplift.

### SB-4 (Medium) — Defoliation timing has no work-order gate or grade effect

- Location: `src/farmbench/tools/registry/machinery.ts:127` is the only `beet_defoliator_lifter`
  reference; no defoliation operation exists in the order schema. The only lifter consequence is
  the 6% tare/breakage in `crop-completion-harvest.ts:1145-1154`.
- Evidence: **SV**.
- Effect: the mandatory failure row "skip or mistime defoliation" cannot be triggered; skipping it
  has no consequence other than how the lift was scoped.
- Fix: add a defoliation pass (work order or harvest sub-step) that clears a persisted
  `defoliated` stamp, and price tare/root breakage when lifting undefoliated or late; or document
  that the lifter performs defoliation and remove the row.
- Positive regression: lift without defoliation → higher tare/lower value; defoliated → baseline.
- Negative regression: defoliation after lifting is refused and does not retroactively fix tare.

## Summary

| ID | Severity | Status |
|---|---|---|
| SB-1 | High | Open |
| SB-2 | Medium | Open |
| SB-3 | Medium | Open |
| SB-4 | Medium | Open |
