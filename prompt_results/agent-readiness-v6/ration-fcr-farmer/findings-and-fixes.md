# Findings and fixes - ration-and-FCR farmer

Ranked. Source-verified. No runtime probe was run.

## Summary

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 0 |
| Medium | 4 (2 original + 2 enhancement pass) |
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
- Re-verified: `registry-livestock.ts:675-682`, `:961-966`; `livestock-ration.ts:460-472`;
  `livestock-husbandry.ts:365-380` (source-verified). Fix assessment: Valid as written; no
  collision with another report's fix was found.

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
- Re-verified: `registry-livestock.ts:582-600`, `:823-869` (source-verified).
- Improved fix: `persistedMix` is a list of product ids, not lot ids (`registry-livestock.ts:594-599`),
  so feeding it into the debit loop would debit ingredient lots - the opposite of the stated intent -
  and could pick the wrong lot when a product has several lots. Instead, when
  `lot.productId === 'tmr-ration'`, debit only `lotIndex` and ignore caller `components` for debits
  entirely; keep `persistedMix` as the scoring input only (`rationComponents`, `:600`, `:626-631`).
  Regression scenarios: positive - feed a TMR lot with its original ingredient list; only the TMR
  lot's quantity falls and the call succeeds even if an ingredient lot is empty; negative - a raw
  multi-component feed (not TMR) still debits every named lot exactly once.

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
- Re-verified: `livestock-ration.ts:346-365`, `:367-382` (source-verified). The catalog still has
  exactly two entries; fix assessment: Valid as written.

---

## RF-49-D (Low, corrected)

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
- **Correction (enhancement pass):** `phaseGainFactor` is not dead local state. It is returned to
  the caller at `registry-livestock.ts:1074` alongside `expectedFeedPhase` (`:1072-1073`), and
  `gainCreditedKg = creditedKg` is deliberate: the handler credits the reserve in full and
  `herdDiscipline` applies the state-derived phase penalty at Night (`livestock-husbandry.ts:351-363`;
  comment at `registry-livestock.ts:816-818`). Fix assessment: **Already implemented** - the
  "use it in the response for observability" option is already present, so only a naming/documentation
  cleanup remains if the field is judged confusing.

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
- Re-verified: `inputs.ts:603-620`, `:1131-1185` (source-verified). The entry has no `available`
  predicate and `herdId` is still used only for the dairy top-dress. Fix assessment: Valid as written.

---

## New findings (enhancement pass)

### NEW-01 (Medium, source-verified) - Repeated TMR feeding always re-arms the acidosis clock

- **File/symbol:** `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock`
  (`rationChanged` :664-674, `feedLot` write :948-966); `src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty`
  (:460-472).
- **Why:** `components` always contains the carrier lot's product id
  (`Array.from(new Set([lot.productId, ...rawComponents]))`, :587), while a TMR feed persists
  `feedLot.components` from `rationComponents` = `persistedMix`, i.e. the ingredient SKUs only
  (:594-600, :952). On the next TMR feed the comparison sees `tmr-ration` as a component absent from
  the persisted list, so `rationChanged` is true even when the ingredient list is identical. With
  the default `transitionDays: 0`, `abrupt` is true and `lastRationChangeYearIndex/Day` are
  re-stamped on every feed (:961-966), so routine daily TMR feeding keeps the flat 0.6 health/day
  acidosis penalty permanently active in `herdDiscipline` (`livestock-husbandry.ts:365-380`).
- **Exact fix:** compare the effective ingredient set on both sides - use `rationComponents` for the
  current feed and the persisted `feedLot.components` for the prior one - or exclude the carrier
  lot label from the comparison; keep the `rationId` comparison first.
- **Positive regression:** feed the same TMR lot twice with default `transitionDays`; the second
  call leaves `lastRationChangeDay` unchanged and no acidosis notice appears at the next Night.
- **Negative regression:** feed a TMR lot whose ingredient list changed; the stamp updates and the
  seven-day penalty applies.

### NEW-02 (Medium, source-verified) - TMR label counts as 100% grain for sorting waste

- **File/symbol:** `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock`
  (`grainInclusionPct` :796-808); `src/farmbench/engine/livestock-ration.ts#sortingWastePct`
  (:775-781); persisted `grainSharePct` at `src/farmbench/tools/registry/inputs.ts:1109`, `:1113`.
- **Why:** `grainComponents` counts a `tmr-ration` component as grain regardless of the mix's actual
  grain share. Feeding a TMR lot with no explicit `components` yields `components = ['tmr-ration']`,
  so `grainInclusionPct` is 100 and `sortingWastePct` returns the 0.25 cap: 25% of the fed kilograms
  are discarded even for a hay/silage-heavy TMR whose persisted `grainSharePct` is far below the 60%
  waste threshold. The lot already stores its true grain share, so the label-based estimate
  contradicts persisted truth.
- **Exact fix:** when `lot.productId === 'tmr-ration'`, derive the grain share from
  `lot.grainSharePct` (or `lot.tmrMix.grainSharePct`) weighted by the TMR kilogram share and compute
  the remaining components from their SKUs; never count the TMR label as a grain SKU.
- **Positive regression:** mix a TMR below 60% grain share, feed it alone; `sortingWaste` is 0 and
  `creditedKg === quantityKg`.
- **Negative regression:** a TMR above 60% grain share still incurs the published waste curve.

---

## Enhancement pass summary

| Finding | Disposition |
|---------|-------------|
| RF-49-A | Confirmed (source-verified) |
| RF-49-B | Confirmed; fix improved (persistedMix is product ids, not lot ids) |
| RF-49-C | Confirmed (source-verified) |
| RF-49-D | Corrected - `phaseGainFactor` is returned at :1074, not dead state; fix already implemented |
| RF-49-E | Confirmed (source-verified) |
| NEW-01 | New Medium - repeated TMR feeding re-arms the acidosis clock |
| NEW-02 | New Medium - TMR label treated as 100% grain for sorting waste |

Counts: confirmed 4, corrected 1, invalidated 0, new 2.
