# Findings and fixes — potato

Severity: Critical/High/Medium/Low per the shared consequence contract. Evidence: **SV**
source-verified, **CA** committed-artifact, **H** historical.

## Resolved since prior audit

Prior run: `prompt_results/consequences/crops/potato/`.

- The prior report's central claims (blight pressure reaches the cure, cure sets storability,
  cellar decay is monotone, protect-clamp is paid once) are **still true in current source** and
  are carried here as gates 3 and 7. No old finding was marked resolved by a new symbol in this
  pass; no old finding is claimed current proof. Historical only.

## Findings (severity-ranked)

### PT-1 (High) — Mandatory post-potato plow is bypassable through the default zoned planting path

- Location: `src/farmbench/tools/registry-work-order-planting.ts:772-786` routes any field with
  zones to `createZonedPlantingWorkOrder` (`:1738`); the `PLOW_REQUIRED` guard lives only in the
  whole-field path (`:1409-1430`). `src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS` enables
  zones, and opening zones are materialized on every field.
- Evidence: **SV**.
- Caller chain: `plant_field` → zoned branch → `planPlantFanout`/`plantZone` → no plow gate;
  harvest settlement later applies `plowPenaltyFactor` 0.85 (`crop-completion.ts:1000`).
- Before/after: `plowRequiredNext` stays true while a follower stand is planted; the documented
  "hard prerequisite" becomes a 15% yield haircut.
- Ledger/NAV: avoids the till cost; may reduce yield.
- Fix: enforce the same plow gate in `createZonedPlantingWorkOrder` (and the zone-commit path)
  before booking, reusing one exported predicate from `field-history.ts#plowObligationFromHistory`.
- Positive regression: zoned `plant_field` after a potato harvest returns `PLOW_REQUIRED`; after a
  completed till it books.
- Negative regression: the whole-field path keeps returning `PLOW_REQUIRED`, and `plowPenaltyFactor`
  0.85 is no longer reachable from the public surface.

### PT-2 (Medium) — Cellar rot clock uses the 7–14 day temporary-holding window as the storage window

- Location: `src/farmbench/engine/crop-quality.ts:358-388` (`rootHoldingDays` reading
  `short_term_holding_hours` 168–336 → 11 days), consumed by `#potatoCellarRotSharePct`
  (`:1189-1215`, time factor capped 1.5), `#potatoHoldingProfile` (`:2383`) and
  `#rootHoldingWindowStatus` (`:391-425`).
- Evidence: **SV** (catalog `grain-handling.json` potato notes say temporary ventilated-shed holding;
  prompt expects a 10–30 day clamp and 1–12% per 30 days).
- Effect: after 11 days a normally stored potato lot is "overdue" and the rot multiplier is at its
  ceiling (elapsed/window ≥ 1.5 at ~17 days), so cellar rot is over-priced early and the alert is
  permanently on.
- Fix: give the cellar clock its own storage-life window (e.g. a `rootStorageDays` derived from
  the 1–12%/30-day loss band, not the temporary holding hours), or clamp the rot time factor at
  1.0 and keep `short_term_holding_hours` for the pre-storage alert only.
- Positive regression: a lot at 30 days has rot share below the ceiling and no "exceeded" alert.
- Negative regression: a frozen/wet clamp still reaches the documented maximum loss.

### PT-3 (Medium) — Harvest reports a spot fallback for potato that the sale path then refuses

- Location: `src/farmbench/engine/timing-curves.ts:1102-1108` (`contractSettlementMode` returns
  `spot_fallback` for an unsigned potato crop) and `crop-completion-harvest.ts:737-743,1364-1368`
  (0.8 factor and report) versus `timing-curves.ts:1069-1072` (`CONTRACT_SALE_STRICT_CROPS`
  contains potato) and `market-sale-paths.ts:127,572-577` (`contractSaleMode` → `no_contract` →
  refusal).
- Evidence: **SV**.
- Effect: the agent is told a fallback settlement exists, receives a 20% value haircut, and then
  cannot sell the lot anywhere without a contract.
- Fix: make the two functions agree. Either remove potato from `CONTRACT_SALE_STRICT_CROPS` (then
  the 0.8 fallback is real) or have `contractSettlementMode` return a `no_contract` mode for
  strict crops and state it in the harvest report/observation.
- Positive regression: unsigned potato harvest report and sale decision both say
  `spot_fallback` and the sale settles at 0.8×.
- Negative regression: signed potato contract still settles at the contract price and the
  refusal never appears.

### PT-4 (Medium) — Processor/food-hub/CSA potato grade matrix is advisory only

- Location: `src/farmbench/engine/crop-quality.ts:2364-2380` (`POTATO_GRADE_OUTLET_ROWS`,
  `potatoOutletGradeDecision`) consumed at
  `src/farmbench/tools/registry/markets-specialty.ts:1605-1612` as `potatoGradeAdvisory` data.
- Evidence: **SV**.
- Effect: a `sample` lot is not refused at the processor and a `sample` lot is not discounted at
  the food hub/CSA beyond the generic 15% grade discount; the published per-outlet decision has
  no settlement effect.
- Fix: turn the decision into a gate before `postSpecialtySettlement` (refuse on `refuse`,
  apply the outlet discount on `discount`), or document the matrix as advisory in the spec.
- Positive regression: processor + sample → refusal with the shared zero-value disposal.
- Negative regression: food hub + US No.2 → pays with the documented discount, not a refusal.

### PT-5 (Low) — Blight pressure has two different history authorities

- Location: `src/farmbench/engine/agronomy.ts:1515-1525` (`priorPotatoSeasons` counts exact
  potato records) versus `src/farmbench/engine/crop-completion-harvest.ts:921-935`
  (`solanaceousSuccessorPressure` over the solanaceae host group).
- Evidence: **SV**.
- Effect: none today (potato is the only solanaceous catalog crop) but the two paths can diverge
  when another solanaceous crop is added.
- Fix: export one `solanaceousPressureFromHistory` and use it in both places.
- Positive regression: with a second solanaceous crop in history both paths return the same
  pressure.
- Negative regression: a non-solanaceous predecessor stays 0 in both.

## Summary

| ID | Severity | Status |
|---|---|---|
| PT-1 | High | Open |
| PT-2 | Medium | Open |
| PT-3 | Medium | Open |
| PT-4 | Medium | Open |
| PT-5 | Low | Open |
