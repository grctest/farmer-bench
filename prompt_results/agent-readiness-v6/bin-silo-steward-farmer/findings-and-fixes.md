# Findings and fixes - Bin-and-silo steward farmer

Ranked Critical / High / Medium / Low. Counts: Critical 0, High 0, Medium 1, Low 2.

## F-42-1 - Caller controls aeration exchange rate

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/storage.ts:1239`; `src/farmbench/engine/drying.ts#aerateGrainLot` (`:1712-1764`), `#aeratedMoisturePct` (`:827`).
- Why: `exchangeRatePerHour` is forwarded from the caller (default 0.1, engine
  bound 0..1). The moisture change is `equilibrium + (current - equilibrium) *
  exp(-rate * hours)`, so passing 1.0 always dominates a realistic rate for the
  same fan cost. This is a caller-controlled efficacy knob on the persona's core
  conditioning action; it lets an agent dry to equilibrium in one cheap call.
- Exact fix: derive the exchange rate from persisted structure airflow
  (CFM/capacity, fan curve) or a catalog handling class, clamp it to a published
  per-bin band, and echo any caller value as `ignoredArgs`. Keep airflowHours
  bounded.
- Positive regression: two bins with different published airflow exchange
  moisture at different rates for equal fan hours.
- Negative regression: a caller-supplied `exchangeRatePerHour` cannot exceed the
  derived bin rate.

Re-verified (source-verified): `src/farmbench/tools/registry/storage.ts:1239` still forwards `exchangeRatePerHour` (default 0.1) while fan cost is the constant at `:1240`; the engine bound 0..1 is `src/farmbench/engine/drying.ts:1737-1739`, and the moisture formula consumes it at `:1756-1764`. The fix is valid as written.

## F-42-2 - `binPrepSpoilageMultiplier` hides `capacity` behind a cast

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/storage-logistics.ts#binPrepSpoilageMultiplier` (`:666-696`).
- Why: the parameter type is
  `Pick<StructureState, 'lastBinPrepYearIndex' | 'lastBinPrepDay' | 'binBaited'>`
  but the body reads `(structure as { capacity?: number }).capacity` (`:679`).
  The empty-bin guard silently degrades if a caller passes an object without
  capacity, and the cast defeats the type checker. This is the residue of
  M-42-3: the Night caller now passes stored quantity
  (`src/farmbench/engine/market-system.ts:518-524`), but the contract is not
  enforced.
- Exact fix: add `'capacity'` to the `Pick` (and `capacityUnit` if needed), or
  take an explicit `{ storedQuantity, capacity }` argument; remove the cast.
- Positive regression: a caller that omits capacity fails to type-check.
- Negative regression: existing Night shrink factors are unchanged.

Re-verified (source-verified): the cast is still at `storage-logistics.ts:679` and the `Pick` at `:668-671` still omits `capacity`; the Night caller passes `binQuantities` (`market-system.ts:471-480, 518-524`). Improved fix: also normalize units before the empty-bin comparison - `storedQuantityInStructure` sums raw `lot.quantity` (`storage-logistics.ts:762-771`) while `capacity` is in the structure's `capacityUnit`, so an oilseed lot held in a bushel bin by weight is compared as if pounds were bushels (the same mixed-unit defect as F-42-3). Regression additions: a weight-unit lot in a bushel bin neither suppresses nor spoils prep credit incorrectly; a full bushel bin never receives prep credit.

## F-42-3 - Engine `transferGrainLot` capacity math is unit-naive

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/storage-logistics.ts#transferGrainLot` (`:912-934`).
- Why: it sums raw `lot.quantity` across all units and compares to `capacity`
  with no normalization. A bin holding bushels plus a cwt root lot compares
  incomparable numbers. The public `manage_storage` move path pre-checks in cwt
  (`src/farmbench/tools/registry/storage.ts:458-459`, `:2409`), so this is not
  reachable through the audited tool surface, but the exported engine helper is
  unsafe for any other caller.
- Exact fix: normalize both sides with `rootQuantityCwt(quantity, unit)` before
  comparing, and require a capacity unit.
- Positive regression: mixed bu/cwt lots are accepted or refused by true cwt capacity.
- Negative regression: single-unit moves behave exactly as before.

Re-verified (source-verified): `transferGrainLot` still sums raw `candidate.quantity` and compares to `capacity` (`storage-logistics.ts:925-934`); the public root-lot path normalizes in cwt (`tools/registry/storage.ts:440-479, 2394-2429`), so the helper defect is not reachable through audited tools. The fix is valid.

## New findings (enhancement pass)

## NEW-01 - `storedQuantityInStructure` compares raw mixed units against bushel capacity

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/storage-logistics.ts#storedQuantityInStructure` (`:762-771`); consumers `src/farmbench/tools/registry/storage.ts:570, 920, 1443, 1462`, `src/farmbench/tools/registry/machinery-logistics.ts:662-669`, `src/farmbench/engine/crop-completion-harvest.ts:464-471`.
- Why: the helper sums `lot.quantity` without unit conversion, and every consumer treats the total as bushels against a `bu` capacity. A weight-unit lot (oilseed `lb`, root `cwt`) stored in a bushel structure - `market-system.ts:545-546` explicitly contemplates oilseed lots in `bu` structures - is counted as if its weight were bushels, overstating occupancy and blocking legitimate intake/prep/harvest storage.
- Exact fix: convert each lot to the structure's capacity unit (oilseed test weight for lb -> bu, `rootQuantityCwt` for root units) before summing, or refuse unit-incompatible storage at intake so the helper only sees bushels.
- Positive regression: a bin with 1,000 lb of soybeans (~17 bu) and 1,000 bu capacity reports ~983 bu available, not 0.
- Negative regression: all-bushel bins report exactly the same occupancy and capacity as today.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| F-42-1 | Confirmed (source-verified) |
| F-42-2 | Confirmed; improved fix adds unit normalization |
| F-42-3 | Confirmed (source-verified; not reachable through audited tools) |
| NEW-01 | New (Low) |

Counts: confirmed 3, corrected 0, invalidated 0, new 1.

Fix assessments: F-42-1 valid as written; F-42-2 needs improvement (unit normalization added above); F-42-3 valid as written; NEW-01 carries its own fix above.
