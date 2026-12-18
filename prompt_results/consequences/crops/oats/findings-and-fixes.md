# Findings and fixes — oats

Severity per the shared consequence contract: **Critical** (state corruption,
harness crash, money mint, core-loop blocker), **High** (major missing
consequence, exploitable bypass, material compliance or valuation failure),
**Medium** (partial mechanic, hidden state or material agent friction), **Low**
(localized schema/document/helper drift).

All findings are **source-verified** in the current working tree unless labeled
otherwise. None is runtime-probed: no probe was authorized.

## Resolved since prior audit

Prior `prompt_results/consequences/crops/oats/` reports are **historical** and
were used only as leads. Their findings, re-checked against current source:

| Prior id | Status now | Current evidence |
|---|---|---|
| F1 (High) — unharvested oats writes no carry-over marker | **Still open** — renumbered **F6** below, lowered to Medium because rotation pressure still prices the history row | `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS:689-693` still lists only `pumpkin` and `dry_bean`; `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure:1722-1749` does count the oats host-group row |
| F2 (Medium) — contract-discounted settlement without a buyer is a 20% haircut | **Still open as documented behaviour**, not a defect: `CONTRACT_DISCOUNTED_CROPS` includes `oats` and `CONTRACT_FALLBACK_FACTOR` is 0.8; no code change found necessary | `src/farmbench/engine/timing-curves.ts:1047-1110` |
| F3 (Low) — nurse-crop grain cannot be minted | **Resolved as not-a-defect**: `harvestToInventory` refuses `cover_crop` handling or a null base price, and `terminateIntercrop` mints no lot | `src/farmbench/engine/harvest.ts#harvestToInventory:808-816`; `src/farmbench/engine/intercropping.ts:427-475` |

---

## F1 (High) — Oats has no pest/disease profile, so disease consequences are unreachable

- **Where:** `src/farmbench/engine/pests.ts#PEST_PROFILES:339-507` has no
  profile whose `cropIds` includes `oats`; consumers
  `#profileForCropState:517-559`, `src/farmbench/engine/crop-zones.ts#cropWeatherStress:1915-1946`,
  `src/farmbench/engine/agronomy.ts:1663-1755`,
  `src/farmbench/engine/crop-completion-harvest.ts:1348-1366`. No oats entry in
  `CROP_SPRAY_WINDOWS` either.
- **Caller chain:** `plant_field` → oats stand → agronomy `cropWeatherStress` →
  `profileForCropState('oats', …)` returns `undefined` → `infectionPressure`
  stays 0 → `pestQ = 1` → `applyHarvestCompletion` finds no settlement profile
  → `pestValueFactor = 1`.
- **Persisted before/after:** before, `stand.infectionPressure` is absent;
  after a cool wet boot–anthesis window with no scouting or spray, it is still
  absent and `stand.settledPestProfileId` is never written. For barley or
  winter wheat the same window writes pressure and can settle a disease loss.
- **Ledger/NAV effect:** none for oats; the disease-loss channel is always 1.
- **Severity:** High — a required failure class has no implemented consequence.
- **Exact fix:** register a **sourced** oat disease profile in `PEST_PROFILES`
  (`cropIds: ['oats']`, stage gate, leaf-wetness threshold, action threshold,
  max loss, treatment cost/efficacy), or, if no source exists, record the
  exclusion in `oats.json` and the crop guide and remove any claim that oats
  scouting is meaningful. Do not copy fusarium numbers from barley without a
  source.
- **Negative regression:** plant oats, advance to flowering under a wet canopy
  with no spray, `get_field_status` → harvest. Assert
  `stand.infectionPressure > 0`, a disease alert with a resolving
  `enablingTool`, and `diseaseSeverityYieldFactor < 1` at harvest. Fails today.
- **Positive regression:** same run with a timely `spray_field` fungicide →
  assert `sprayControlRecently` cuts pressure to 0.3× and the harvest value is
  higher without a second multiplier. Passes only after the fix.

## F2 (High) — The same wet oats lot is charged different elevator drying fees by outlet

- **Where:** `src/farmbench/tools/registry/logistics.ts:1654-1663` passes the
  literal `8` (cents/bu **per point**) to `elevatorDryingFeeCents`;
  `src/farmbench/tools/registry/markets-tool-sell-spot.ts:531-556` passes
  `null` when the profile band is null, which
  `src/farmbench/engine/elevator.ts#elevatorDryingFeeCents:206-245` turns into
  the flat `PROVISIONAL_ELEVATOR_DRYING_CENTS_PER_BU` = 8. The committed oats
  profile has `elevator_drying_fee_cents_per_bu_per_point: null`
  `[committed-artifact: src/farmbench/catalog/data/grain-handling.json#oats]`.
- **Caller chain:** `sell_spot` handler → `elevatorDryingFeeCents(…, null)`;
  `settle_elevator` handler → `elevatorDryingFeeCents(…, 8)`.
- **Persisted before/after:** one 1,000 bu oats lot at 15% moisture:
  `sell_spot` charges 8,000 ¢; `settle_elevator` charges 16,000 ¢ (2 points ×
  8 ¢ × 1,000 bu). At 16%: 8,000 ¢ vs 24,000 ¢. Cash and NAV differ by outlet
  for the same lot truth.
- **Severity:** High — material valuation failure and inconsistent settlement.
- **Exact fix:** add one resolver (for example
  `elevatorDryingTermsForCrop(profile)` in `engine/elevator.ts`) returning a
  per-point rate; `settle_elevator` must pass the profile rate, never a literal;
  when the catalog band is `null`, both outlets must use the same documented
  fallback (or zero) and disclose it in `dryingFeeStatus`. Optionally add a
  sourced oats fee/shrink band.
- **Negative regression:** split one wet oats lot; `sell_spot` one and
  `settle_elevator` the other. Assert equal `dryingFeeCents` and equal net cash
  for the same quantity/moisture. Fails today (8 vs 16 ¢/bu).
- **Positive regression:** a ≤13% oats lot → both outlets charge 0 and pay the
  same net. Passes today.

## F3 (Medium) — The mycotoxin index starts at 14% while oats' safe ceiling is 13%

- **Where:** `src/farmbench/engine/drying.ts#mycotoxinRiskIndex:1355`
  (`effectiveMoisturePct - 14`); the catalog profile is read by
  `#mycotoxinCoefficientForProfile:1301-1321` but its safe ceiling is not used
  as the wetness floor.
- **Caller chain:** sale-grade cap and Night co-storage stamp both call
  `mycotoxinRiskIndex` with `mycotoxinRiskContextForLot`.
- **Persisted before/after:** a 13.5% oats lot at 20 °C held 120 h scores
  index 0; with the floor at the committed 13% it would score about 21.6. The
  lot is above its published safe band yet priced as dry.
- **Ledger/NAV effect:** understated risk can keep a damp lot at US No. 2
  instead of the sample cap, and understates mate contagion.
- **Severity:** Medium.
- **Exact fix:** derive the wetness floor from the lot profile's
  `safe_storage_moisture_pct.max` (oats 13), falling back to 14 when no profile
  exists; document any recalibration of corn (15% ceiling would move its
  already-calibrated curve, so the change needs an explicit calibration note).
- **Negative regression:** store 13.5% oats 120 h at 20 °C → assert index > 0
  and the sale readout/`sample` flag reflects it. Fails today (0).
- **Positive regression:** 12.5% oats for the same hours → index 0 and no
  sample cap. Passes today.

## F4 (Medium) — Aeration regrades oats on the legacy 15% band, not the 13% safe band

- **Where:** `src/farmbench/engine/drying.ts#aerateGrainLot:2210-2216` passes
  `safeMaxPct` only for sorghum; `#grainGradeAfterDrying:2816-2836` then uses
  the legacy 15%/18% bands.
- **Caller chain:** `manage_storage action=aerate` → `aerateGrainLot`.
- **Persisted before/after:** a `high moisture` oats lot aerated 16% → 13.3%
  is regraded to `US No. 2` (`≤15`), its value gains the grade retention ratio
  (≈8% net), while `wetHoldingHours` is retained because 13.3 > 13. The lot is
  still above the safe band but priced as if safer.
- **Severity:** Medium.
- **Exact fix:** pass
  `grainMoistureBandsForCrop(lot.productId).safeMaxPct` for every grain
  profile, not only sorghum, so oats must reach ≤13 to regrade.
- **Negative regression:** aerate 16% oats to 13.3% → assert the grade stays
  `high moisture` and the wet clock is not cleared. Fails today.
- **Positive regression:** aerate to ≤13% → assert `US No. 1` and the wet
  clock cleared. Passes today.

## F5 (Medium) — Aeration can raise moisture above the safe band without a wet clock

- **Where:** `src/farmbench/engine/drying.ts#aerateGrainLot:2188-2247` writes
  the new (possibly higher) `moisturePct` but only calls `clearWetClockIfDry`;
  `#grainNightShrinkLossBase:671-681` prices the wet-bin branch only when
  `wetHoldingLimitHours` exists.
- **Caller chain:** `manage_storage action=aerate` → Night `grainNightShrinkLoss`.
- **Persisted before/after:** a dry 12% oats lot aerated 24 h with humid air
  (equilibrium ~18.5%) rises to about 17.9%
  (`18.5 − 6.5 × e^−2.4`) with no `wetHoldingHours` /
  `wetHoldingLimitHours`; Night then charges the 0.1%/day baseline instead of
  wet-bin spoilage and never emits `WET_HOLDING_LIMIT`. The lot becomes wet
  without the wet consequence.
- **Severity:** Medium (hidden state).
- **Exact fix:** in `aerateGrainLot`, when the resulting moisture exceeds the
  profile safe max and the lot has no clock, stamp `wetHoldingClockAtHarvest`
  with `initialHours: 0`; never clear a clock on a remoistening pass.
- **Negative regression:** aerate a dry oats lot with high-equilibrium air
  above 13% → assert a wet clock exists and Night uses the wet-bin branch.
  Fails today.
- **Positive regression:** aerate with dry air to ≤13% → no clock, no wet-bin
  loss. Passes today.

## F6 (Medium) — Unharvested oats writes no carry-over marker or alert (prior F1)

- **Where:** `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS:689-693`
  (pumpkin, dry bean only); consumers `#unharvestedHistoryMarkers:720-730`,
  `#unharvestedCarryoverFitnessFactor:745-777`; alert mapping
  `src/farmbench/engine/observe-alerts.ts:1176-1180`; planting fitness
  `src/farmbench/engine/crop-completion.ts:845-857`.
- **Persisted before/after:** plant oats, never harvest, roll to year 2, plant
  barley → markers `[]`, fitness exactly 1. The stand itself persists and
  blocks the field, and rotation pressure still counts the history row, so the
  consequence is partial rather than absent.
- **Severity:** Medium.
- **Exact fix:** add `oats: 'unharvested_oats'` to the marker table and extend
  the alert's crop mapping, or document why small grains are excluded.
- **Negative regression:** unharvested oats then barley →
  `unharvestedCarryoverFitnessFactor` 0.94 and a
  `field:unharvested:<fieldId>:<cropId>` alert. Fails today.
- **Positive regression:** harvested oats then barley → fitness exactly 1.
  Passes today.

## F7 (Low) — The intercrop description advertises `oats-nurse`, but the id is `oats_nurse`

- **Where:** `src/farmbench/tools/registry/intercropping.ts:31` says
  `oats-nurse`; `src/farmbench/engine/intercropping.ts:62` registers
  `oats_nurse`; `#isIntercropId:107-110` matches exactly.
- **Persisted before/after:** `plant_intercrop companionId='oats-nurse'` →
  `UNKNOWN_PRODUCT`, no state; `oats_nurse` → field `intercrop` record and a
  2,200 ¢/ac seed debit.
- **Severity:** Low (document drift).
- **Exact fix:** change the description to `oats_nurse`.
- **Negative regression:** call with `oats-nurse` → assert the refusal lists
  `oats_nurse`, or an explicit alias is added.
- **Positive regression:** call with `oats_nurse` → order accepted, cost
  debited once.

## F8 (Low) — Whole-number `seedUnits` makes the default 2.5 bu/ac rate unrepresentable on fractional acres

- **Where:** `src/farmbench/tools/registry-work-order-planting.ts:974-991` and
  `:2024-2039`; `src/farmbench/tools/registry-types.ts#numberArg:405-412`
  (missing value defaults to 0); zone acres rounded to 0.001 in
  `src/farmbench/engine/scenario.ts:251`.
- **Persisted before/after:** 2.5 bu/ac on a 13.37-acre zone = 33.425 bu →
  `VALIDATION_ERROR: seedUnits must be a whole-number quantity` unless the
  caller passes 33 (population factor 0.987) or 34 (1.7% more seed).
- **Severity:** Low (agent friction; whole-field 40 ac is fine at 100 bu).
- **Exact fix:** publish `suggestedSeedUnits` (floor/ceil with the population
  consequence) in the planting result, and accept a caller rate within a
  half-bushel tolerance of the catalog target.
- **Negative regression:** plant oats on a fractional-acre zone with no
  `seedUnits` → assert a suggestion is returned instead of a bare refusal.
- **Positive regression:** pass the suggested integer → order accepted with a
  reported population factor ≥ 0.98.

## F9 (Low) — The oats seed SKU is priced far below the crop and the provisional seed model

- **Where:** `src/farmbench/catalog/data/products/seed.json#seed-oats`
  (45 ¢/bu) versus `src/farmbench/engine/crop-valuation.ts:
  #provisionalCropSeedCostCents:21-38` and the crop's own 400 ¢/bu base price.
- **Persisted before/after:** planting 100 bu on 40 acres with seed inventory
  debits 4,500 ¢; without seed inventory the provisional path debits
  144,000 ¢. The same physical seed is worth 32× more on one path than the
  other, and at 32 lb/bu the SKU is about 1.4 ¢/lb.
- **Severity:** Low (catalog estimate, but a material margin inconsistency).
- **Exact fix:** replace the placeholder with a sourced seed price, or mark the
  SKU as `placeholder` and refuse it as a scored seed-cost basis until
  calibrated.
- **Negative regression:** `order_input` 100 bu `seed-oats`, plant, assert the
  `seed` ledger debit equals the published SKU price and that the result
  discloses the basis. Passes today but the basis is implausible.
- **Positive regression:** plant with no seed inventory, assert the provisional
  model debit is disclosed separately. Passes today; the two bases must never
  be silently swapped.
