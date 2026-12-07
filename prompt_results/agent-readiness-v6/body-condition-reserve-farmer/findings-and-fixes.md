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

## BC-03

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

## BC-01 (resolved — do not re-report)

No `feed_livestock` registration remains, and `herdStatus` alerts name
`manage_livestock`/`give_colostrum`/`get_observation` as enabling tools. Confirmed
in current source.

## Summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 2 (BC-02, BC-03) |
| Low | 0 |
