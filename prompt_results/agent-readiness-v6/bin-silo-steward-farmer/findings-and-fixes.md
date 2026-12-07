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
