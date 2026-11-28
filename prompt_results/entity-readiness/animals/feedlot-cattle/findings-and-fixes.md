# Findings and fixes — feedlot cattle

Severity per prompt; each finding has an exact file/symbol fix plus positive/negative regression scenarios. All claims source-verified against current code.

## FF-F1 — MEDIUM — `beef_feedlot` alias is tool-level, not catalog-level
**Finding.** `parseAnimalCatalog:17-46` validates exact ids and rejects duplicates; it does not resolve aliases. `canonicalSpeciesId:1373-1376` maps `beef_feedlot`/`feeder_cattle`/`feedlot_cattle` → `feedlot` on the buy/tool path, and `calibrated-livestock.ts#CalibratedSpeciesId` has a separate `beef_feedlot` key (`:27,52-57`). The prompt describes a "calibrated alias" in the catalog domain.
**Fix.** Document the alias location in `lat.md/catalog-loaders.md`, or add an explicit alias resolution in `parseAnimalCatalog` that maps to the same feedlot definition without hiding a distinct choice.
**Regressions.** + `buy_livestock species=beef_feedlot` → feedlot herd. − unknown alias → `UNKNOWN_SPECIES`.

## FF-F2 — MEDIUM — No pre-purchase facility/THI/pen-condition disclosure
**Finding.** Facility capacity and CFO status are catalog data (`facility_beef_confinement_barn` 600 head/is_cfo true; `facility_beef_open_lot` 1,000 head/is_cfo false) and are bound in `buyLivestock:1582-1599`; heat windows are alerted at `observe-alerts.ts:1800-1822` and `:1188-1212`. No tool returns `facilityId`, `isCfo`, `capacityHead`, `thiBand` or `penCondition` before the agent commits head.
**Fix.** Add those fields to `get_livestock_guide`/`get_herd_status` with the seeded THI forecast from `weatherForRunDay`.
**Regressions.** + agent sees band/capacity before placing. − over-cap or wrong-facility placement rejected with a specific code.

## FF-F3 — MEDIUM — No dedicated mud/cold-pen penalty authority
**Finding.** Heat intake is live (`heatIntakeFactor` at `livestock-tick.ts:236-237`), and generic wet-cold bedding penalties exist (`lat.md/livestock-systems.md#Welfare and husbandry:45`), but no `penMudPenalty` or cold-pen factor tying pen condition to gain/grade was found.
**Fix.** Add a state-derived `penConditionGainFactor` in `livestock-husbandry.ts`, consume it in `advanceHerdForTick` and publish the band in observation.
**Regressions.** + moderate pen → full gain. − mud/cold pen → lower gain and grade ceiling.

## FF-F4 — LOW — No dedicated pen-cleaning care id
**Finding.** `CARE_TASK_SPECS:54-135` has a generic `clean` task; `ROUTINE_PROCEDURES:35-89` has no `pen_cleaning` entry for feedlot.
**Fix.** Add a priced `pen_cleaning` routine (or species chore) for `feedlot`, with a claim-once guard and a due-work alert.
**Regressions.** + clean pen clears the penalty. − duplicate claim rejected.

## FF-F5 — LOW — No seeded prime-vs-standard cash comparison
**Finding.** The grade ladder is source-live: `beefCarcassGrade:209-243` grades prime/choice/select/standard from weight, ration completeness and health, and `grade-discounts.ts` prices haircuts, but no fixed-seed two-pen probe was run to show equal-weight higher grade earns more cash.
**Fix.** Add a seeded paired probe asserting prime cash > standard cash at equal weight and that a caller grade label is ignored.
**Regressions.** + higher grade pays more. − caller-supplied grade/price does not change settlement.

## Now-fixed (stale findings removed)
- **Stale F6 "phase gain penalty not seeded-probed / dormant" — FIXED as a live path:** `cattlePhaseGainFactor:138-146` (gap factors 0.8/0.6) is consumed by `livestock-husbandry.ts:356` and `tools/livestock/registry-livestock.ts:576`.
- **Grass-only grade hit is live:** `beefCarcassGrade:229-239` caps an incomplete ration at `standard`; not a finding.
- **Facility capacity enforcement is live:** catalog 600/1,000 head values bound through `buyLivestock:1582-1599`; only the pre-commit *disclosure* is FF-F2.
- Stale F2/F3 "no THI/mud factor" are re-stated as FF-F2/FF-F3 with exact current symbols; no runtime success is claimed.
