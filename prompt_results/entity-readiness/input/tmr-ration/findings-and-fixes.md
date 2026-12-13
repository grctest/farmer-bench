# Findings and fixes - TMR ration

Fixed setup for any future runtime evidence: seed **42**, current ruleset (`realism_v1`), standard diversified farm, 365 days. Runtime was **not re-probed** in this batch; every finding is source-verified unless marked otherwise.

## TMR-01 - Abrupt switch penalty is evadable by a caller-declared transition length

- **Severity: High**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/tools/livestock/registry-livestock.ts:689-696` (`transitionDays` from args; `abrupt = rationChanged && transitionDays < 7`), `src/farmbench/engine/livestock-ration.ts:454-472` (`RATION_TRANSITION_DAYS`, `rationSwitchPenalty`), `src/farmbench/engine/livestock-husbandry.ts:365-380` (Night consumer), `src/farmbench/engine/livestock-ration.ts:425-431` (feed-time acidosis hazard).
- **Why it matters:** Nothing persists that a step-down took place. An agent can swap the entire ration in one call, write `transitionDays: 7`, and skip both the 4-point acidosis hazard and the 7-day 0.6 health/day penalty. The published discipline therefore prices honesty, not behaviour.
- **Exact fix:** Ignore caller `transitionDays` for penalty purposes. Derive it from persisted evidence: keep a `rationTransition` record on `HerdFeedLotState` written by earlier feed calls (old components, new components, start day) and treat the switch as abrupt unless the record covers at least `RATION_TRANSITION_DAYS` with step-down mixes. At minimum accept a caller transition only when the old and new component sets differ by at most one component per elapsed day.
- **Positive regression:** Feed mix A, then mix B seven persisted days later through intermediate mixes; assert no acidosis hazard and no active `rationSwitchPenalty`.
- **Negative regression:** Feed mix A then mix B on the same day with `transitionDays: 7`; assert the feed result carries `ACIDOSIS_RISK` and the Night pass activates the switch penalty.

## TMR-02 - Bare TMR label fed beside its four components still scores 0.75

- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/livestock-ration.ts:255-267` (early return before the fed set is read), `src/farmbench/tools/livestock/registry-livestock.ts:640-645` (feed call passes `persistedMix`, undefined for a bare lot).
- **Why it matters:** A call that feeds a bought `tmr-ration` lot together with hay, silage, cattle-grain and mineral-mix is a complete dairy ration, yet it returns `complete: false`, `missing: [all four]`, `outputMultiplier: 0.75`. The same list is persisted and re-scored on Night, so the false negative lasts the whole feeding period.
- **Exact fix:** In the dairy branch, when `fed.has('tmr-ration') && mixedComponents === undefined`, evaluate `fed` against `TMR_COMPONENTS` first and return the complete result when all four are present; keep the 0.75 `RATION_INCOMPLETE` return only when none of the components is present.
- **Positive regression:** Feed `tmr-ration` plus the four component lots; assert `rationComplete: true`, `outputMultiplier: 1`.
- **Negative regression:** Feed `tmr-ration` alone; assert `RATION_INCOMPLETE`, 0.75, and the four missing components named.

## TMR-03 - One identity for bought and mixed TMR, with a bypassable null supplier

- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/catalog/data/products/feed.json:100-115` (`supplier_id: null`, "Made on-farm with mix_tmr", 45c/kg), `src/farmbench/tools/registry/inputs.ts:179-186` (caller supplier wins), `src/farmbench/engine/input-market.ts:623-633` (only category is checked), `src/farmbench/tools/registry/inputs.ts:1105-1134` (`mix_tmr` mints the same id).
- **Why it matters:** The audit premise calls this a purchased feed product, while the catalog says on-farm-made with no supplier. Because `order_input` accepts a caller-named supplier, a bought lot and a wagon-mixed lot share one SKU, and only the optional `components`/`tmrMix` seam tells them apart downstream.
- **Exact fix:** Refuse `order_input` for any product whose `supplier_id` is null with a specific code (for example `NOT_PURCHASABLE`) and an `enablingTool: mix_tmr`, or split the identities into `tmr-ration-bagged` (priced, supplied) and `tmr-ration` (mixed output).
- **Positive regression:** `mix_tmr` output carries `productId: 'tmr-ration'` plus `components` and `tmrMix`.
- **Negative regression:** `order_input` for `tmr-ration` is refused with the specific code even when `supplier: "coop_standard"` is passed.

## TMR-04 - Mixed TMR is charged 25% sorting waste as if it were pure grain

- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/tools/livestock/registry-livestock.ts:816-828` (grain inclusion from `components`, where the single component is the `tmr-ration` label, counted as grain at `:819`), `src/farmbench/engine/livestock-ration.ts#sortingWastePct:775-781`.
- **Why it matters:** `mix_tmr` persists `grainSharePct` (bounded 40-85%) on the lot, but the feed handler ignores it. Feeding any mixed TMR computes 100% grain inclusion and applies the maximum 0.25 waste, so 25% of the fed quantity is never credited as reserve. A balanced 60% mix should incur no waste.
- **Exact fix:** When `lot.productId === 'tmr-ration'` and `lot.grainSharePct` is defined, use that share for `grainInclusionPct` instead of counting the label as grain; otherwise derive it from `persistedMix` against the grain SKUs.
- **Positive regression:** Feed a mixed lot with `grainSharePct: 60`; assert `sortingWastePct` is 0 and `creditedKg === quantityKg`.
- **Negative regression:** Feed a mixed lot with `grainSharePct: 90`; assert waste is about 0.1875 and the result discloses it.

## TMR-05 - The 7-day dairy top-dress is stamped without feeding and regardless of completeness

- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/tools/registry/inputs.ts:1135-1159` (`mix_tmr` stamps `fedTMRUntilDay/Year` on a dairy herd), `src/farmbench/tools/livestock/registry-livestock.ts:933-996` (feed stamps whenever the lot is `tmr-ration`), `src/farmbench/engine/livestock-tick-helpers.ts:527-532` (`1.1` milk multiplier while stamped).
- **Why it matters:** Mixing a TMR lot into inventory grants a 10% milk boost for seven days even if the herd never eats it, and feeding a label-only 0.75 ration renews the same boost. The boost is therefore an action stamp, not a nutrition outcome.
- **Exact fix:** Remove the `fedTMRUntil` write from `mix_tmr`; in the feed handler stamp it only when `completeness.complete` is true (and clear or shorten it when an incomplete ration is fed).
- **Positive regression:** Mix a TMR lot with a dairy herd present; assert `fedTMRUntilDay` is unchanged.
- **Negative regression:** Feed a bare `tmr-ration` label; assert no top-dress stamp and no `1.1` yield factor on the next Night.

## TMR-06 - Milk fat/protein are advisory volume-only

- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/dairy-operations.ts#deriveMilkComponents:1190-1223` (returns `rationBasis: 'volume-only'`), `#milkSettlementMultiplier:1232-1269`, callers `src/farmbench/engine/livestock-tick.ts:1709`, `src/farmbench/tools/livestock/registry-livestock.ts:1745`, `src/farmbench/tools/livestock/registry-livestock-sales.ts:1202`.
- **Why it matters:** The ration moves milk volume but never fat or protein, the two components that set the settlement multiplier. The economic reach of a better ration is capped at volume.
- **Exact fix:** Add a documented ration-quality term to `deriveMilkComponents` driven by `evaluateRation(...).completeness` (for example a bounded fat/protein delta), keeping SCC and mastitis as the health legs.
- **Positive regression:** At equal volume and SCC, a complete TMR yields a higher `netMultiplier` than an incomplete one.
- **Negative regression:** An incomplete TMR cannot raise components above the current volume-only baseline.

## TMR-07 - Economics not evidenced

- **Severity: Low**
- **Evidence class: source-verified for the provenance; needs-runtime for the economic claim**
- **Where:** `src/farmbench/catalog/data/products/feed.json:111-114` (`estimate`/`low`); no fixed-seed season artifact.
- **Why it matters:** With a 45c/kg TMR and provisional component prices, the margin of the enterprise cannot be established from source alone.
- **Exact fix:** Calibrate feed prices and run a fixed-seed 365-day dairy season; record NAV, feed cost and milk revenue.
- **Positive regression:** A calibrated season shows a positive dairy margin.
- **Negative regression:** A high-feed-price seed shows a loss without a harness fault.
