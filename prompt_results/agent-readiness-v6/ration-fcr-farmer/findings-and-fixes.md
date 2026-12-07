# Findings and fixes - ration-and-FCR farmer

Ranked. Source-verified. No runtime probe was run.

## Summary

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 3 |

---

## RF-49-A

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock`
  (lines 675-682), `src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty` (460-472)
- **Why:** `transitionDays` is used only as a threshold: `abrupt = rationChanged && transitionDays
  < 7`. There is no persisted multi-day ramp and no per-day adaptation. A single feed call with
  `transitionDays: 7` immediately avoids the acidosis clock, while a call with `0` stamps
  `lastRationChangeDay` and applies a flat 0.6 health/day for the next seven days regardless of what
  the agent does afterwards. The advertised "seven-day transition behavior" is therefore not a
  managed transition, only a boolean.
- **Exact fix:** in `feedLivestock`, store a `rationTransition` record
  (`startYearIndex/startDay/sourceRationId/targetRationId/daysRemaining`) when `rationChanged` and
  `transitionDays >= 1`; have `rationSwitchPenalty` consume `daysRemaining` and decay the penalty
  linearly instead of a flat window; only mark fully settled when `daysRemaining` reaches 0.
- **Positive regression:** switch rations with `transitionDays: 7`; assert a transition record is
  persisted and the health penalty decays across seven Night passes rather than being absent on day 1.
- **Negative regression:** switch rations with `transitionDays: 0`; assert the acidosis penalty is
  active the next Night and clears after seven days.

---

## RF-49-B

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock`
  (lines 582-600, 823-869)
- **Why:** `components` is built as `[lot.productId, ...rawComponents]`, and the debit loop splits
  `quantityKg` across every element. When the fed lot is a `tmr-ration` lot (which already embodies
  its ingredient lots) and the caller also passes the original ingredient `components` - exactly
  the documented `components` argument - the handler debits the TMR lot *and* the ingredient lots, or
  returns `INSUFFICIENT_INVENTORY` when an ingredient lot no longer has stock. This contradicts the
  inline comment at 590-593 ("the mixed lot itself is the only lot debited here").
- **Exact fix:** when `persistedMix !== undefined`, use `persistedMix` for the debit set as well as
  scoring (i.e. debit only `lotIndex` for the TMR lot), or ignore caller `components` entirely once
  `lot.productId === 'tmr-ration'`.
- **Positive regression:** mix a TMR lot, feed it with `components` listing the original ingredients;
  assert only the TMR lot's quantity falls and the call succeeds.
- **Negative regression:** feed a raw multi-component ration (no TMR lot) with `components`; assert
  each named lot is debited by its integer share exactly once.

---

## RF-49-C

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-ration.ts#FEED_COMPOSITION_CATALOG`
  (346-365), `#feedHazardFromCatalog` (367-382)
- **Why:** the catalog holds only `mineral-mix` and `sheep-mineral`. Most feed SKUs have no hazard
  profile, so `assessFeedHazard` falls back to the caller `moldRisk` label or the species cross-use
  branch. (Prior RF-03, still open.)
- **Exact fix:** add composition profiles (copper mg/kg, species scope, hazard) for the remaining ration-card SKUs,
  or route `feedHazardFromCatalog` through the product catalog's feed metadata instead of a local table.
- **Positive regression:** feed a non-sheep-scoped high-copper SKU to sheep; assert `COPPER_TOXICITY`.
- **Negative regression:** feed a species-appropriate mineral mix; assert no hazard.

---

## RF-49-D

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock`
  (lines 813-822)
- **Why:** `phaseGainFactor` is computed and then never used (`gainCreditedKg = creditedKg`). It is
  dead local state; the phase penalty is applied later by `herdDiscipline`, so this is harmless but
  misleading and can drift.
- **Exact fix:** remove the `phaseGainFactor` computation (and its `expectedCattlePhase` if unused), or
  use it in the response for observability.
- **Positive regression:** none behavioral; assert the returned data is unchanged after removal.
- **Negative regression:** feeding a mismatched phase still incurs the Night penalty via
  `herdDiscipline`.

---

## RF-49-E

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/inputs.ts#mix_tmr` (603-1190)
- **Why:** the persona prompt describes `mix_tmr` as livestock-gated, but the entry is in the
  `inputs` domain with no `available` predicate, and `herdId` is optional - used only for the dairy
  top-dress (`inputs.ts:1131-1155`). An agent can mix a TMR lot with no livestock at all. This is a
  documentation/availability drift rather than an unsafe action, since no herd state is corrupted.
- **Exact fix:** either add `available: (state) => state.livestock.length > 0` and a `livestock`
  prerequisite, or update the tool description and the persona doc to say the herd is optional.
- **Positive regression:** with no livestock, assert the chosen behavior (rejected if gated, allowed
  if documented).
- **Negative regression:** with a dairy herd and `herdId`, assert the top-dress is stamped on that herd.
