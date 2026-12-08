# Findings and fixes

Ranked Critical / High / Medium / Low. No Critical or High findings were
source-verified. Runtime not re-probed.

---

## BC-02

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-reserves.ts#herdDetailNutritionStatus`
  (line 840), `#nutritionShareAlerts` (867); consumer gap in
  `src/farmbench/tools/registry/foundation.ts#herdStatus` (254) and
  `src/farmbench/engine/livestock-ration.ts#herdRationStatus` (1534).
- **Why:** the worst hunger/thirst tier and affected/hungry/thirsty head counts
  are computed but the functions that produce them have no callers anywhere in
  `src/farmbench`. Standard `get_herd_status` exposes only cover days and ration
  completeness, so the agent cannot see which tier is biting or how many head
  are affected before mortality.
- **Exact fix:** in `herdStatus` (or `herdRationStatus`), compute
  `herdDetailNutritionStatus({ herdId, needs, usableFeed, usableWater })` and
  include `worstHunger`, `worstThirst`, `affectedHead`, `hungryHeads`,
  `thirstyHeads` in the herd row; append `nutritionShareAlerts(status)` to the
  observation alerts.
- **Positive regression:** a herd at 50% feed shows `worstHunger='hungry'` and
  `hungryHeads>0` in `get_herd_status`, plus a feed-share alert.
- **Negative regression:** a fully fed herd shows `worstHunger='ok'`,
  `hungryHeads=0`, no alert.

Re-verified: `herdDetailNutritionStatus` (`livestock-reserves.ts:840`) and
`nutritionShareAlerts` (`:867`) still have no callers in `src/farmbench`, and
`herdRationStatus` (`livestock-ration.ts:1534-1564`) still returns only
`rationComplete`, `completeness`, `feedDaysRemaining`, `waterDaysRemaining`,
`gainPerKgFeed`. The Night loop does emit `HERD_HUNGER_THIRST` notices for
non-herd detail via `rollupCohortHungerThirst` (`livestock.ts:579-607`), so the
gap is specific to standard herd detail. Severity stays Medium (hidden state,
material agent friction). (source-verified)

## [INVALIDATED] BC-03

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-breeding.ts#cullValueCents`
  (line 90; `conditionFactor` at 108) and its only caller at 166.
- **Why:** a condition factor exists in the helper, but the helper's only caller
  is the same-file wrapper and that wrapper is not called anywhere else in
  `src/farmbench`. The live cull/sale valuation therefore ignores body condition,
  so condition monitoring has no economic payoff at sale.
- **Exact fix:** route the live cull/sale valuation (the path used by
  `livestock-sale-gate.ts`/`livestock-processing.ts`) through `cullValueCents(...)`
  with the herd's current `conditionScore`, or apply the same `conditionFactor`
  in that path.
- **Positive regression:** two identical herds differing only in condition (2 vs
  4) sell for different cull values (higher for 4).
- **Negative regression:** the minimum-condition floor (1) never yields negative
  or zero value; equal condition yields equal value.

Invalidated: the wrapper IS live - `defaultCullPriceCentsPerHead`
(`livestock-breeding.ts:148`) calls `cullValueCents` at `:166`, and it is called
by the live sale path (`registry-livestock.ts:2694` via
`liveSaleListedPriceCentsPerHead:2484-2532`, which passes `herd.conditionScore`)
and by the economic-cull handler (`animal-care.ts:1078-1086`, also passing
condition), plus calf/processing quotes (`livestock-processing.ts:1080`,
`quotes.ts:440,571`, `observe-views.ts:1047`). Body condition does reach cull
value in current source. (source-verified)

## BC-01 (resolved — do not re-report)

No `feed_livestock` registration remains, and `herdStatus` alerts name
`manage_livestock`/`give_colostrum`/`get_observation` as enabling tools. Confirmed
in current source.

Re-verified: no `feed_livestock` match anywhere in `src/farmbench`
(enhancement-pass grep). (source-verified)

---

## New findings (enhancement pass)

## NEW-01

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-reserves.ts#reserveAlerts`
  (765; fixed defaults at 719-722); callers
  `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` (2637) and
  `#herdDecisionProjection` (3079-3086 with `RESERVE_REPORT_INPUT`, 2485-2489).
- **Why:** `reserveAlerts(state)` is called with no options, so every herd is
  assessed at a fixed 5 kg feed and 30 L water per head per day. The animal
  catalog carries species-specific needs: dairy_cow 22 kg/80 L, beef_cow_calf
  12/50, sheep 2/5, swine 2.5/8, layer 0.11/0.25, broiler 0.11/0.22
  (`catalog/data/animals/animals.json`). Feed-cover alerts therefore overstate
  cover about 4.4x for a dairy cow (the alert fires long after the herd is
  already short) and understate it about 45x for layers (constant false alerts).
  `herdStatus` uses the species-specific catalog values
  (`foundation.ts:340-341`), so the agent-facing status and the observation
  alerts disagree about the same herd.
- **Exact fix:** resolve per-herd daily needs from the animal catalog inside
  `reserveAlerts` (and `herdDecisionProjection`) instead of applying
  `DEFAULT_ALERT_DAILY_FEED_KG_PER_HEAD`/`DEFAULT_ALERT_DAILY_WATER_L_PER_HEAD`
  to every species; keep the defaults only for an unknown species. Do not change
  the shared constants, which `care.ts:632,657` also consumes as documented
  fallbacks.
- **Positive regression:** a dairy herd holding 66 kg feed reserve (3 days at
  22 kg/day) raises the feed-cover alert, while a layer herd holding 0.55 kg
  (5 days at 0.11 kg/day) does not.
- **Negative regression:** unknown species still use the 5/30 default; a herd
  with zero reserves still alerts for feed and frozen water; each herd still
  produces at most one feed alert id.

## NEW-02

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/foundation.ts#herdStatus`
  (401-403); basis branch in
  `src/farmbench/engine/livestock-tick-helpers.ts#advanceHerdCore` (285-291).
- **Why:** the published `conditionScore` silently mixes a measured live-weight
  BCS (herds with average weight) with a health-derived proxy (aggregate herds),
  and the row carries no `basis` tag. An agent trending condition cannot tell
  which basis it is watching; a health collapse reads exactly like weight loss,
  and `track_condition` seeds history from the same untagged value
  (`animal-care.ts:958-969`).
- **Exact fix:** add `conditionBasis: 'weight' | 'health'` to the herd row in
  `herdStatus`, derived from the same `growthRatioBySpecies` branch used for the
  score, and publish it alongside `bcsTrend`.
- **Positive regression:** a herd with `avgWeightKg` reports
  `conditionBasis='weight'`; a herd without it reports `'health'`.
- **Negative regression:** the numeric `conditionScore` is unchanged for both
  herds and the added field is additive (no existing key renamed).

---

## Enhancement pass summary

| Finding | Disposition | Evidence |
| --- | --- | --- |
| BC-01 | Confirmed resolved (not an open finding) | no `feed_livestock` in `src/farmbench` |
| BC-02 | Confirmed | `livestock-reserves.ts:840,867`; `livestock-ration.ts:1534-1564` |
| BC-03 | Invalidated | `livestock-breeding.ts:148,166`; `registry-livestock.ts:2484-2532,2694`; `animal-care.ts:1078-1086` |
| NEW-01 | New | `livestock-reserves.ts:719-722,765`; `observe-alerts.ts:2485-2489,2637,3079-3086` |
| NEW-02 | New | `foundation.ts:401-403`; `livestock-tick-helpers.ts:285-291` |

Counts: 1 confirmed / 0 corrected / 1 invalidated / 2 new. Runtime not
re-probed.

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 2 (BC-02, NEW-01) |
| Low | 1 (NEW-02) |
