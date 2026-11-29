# Findings and fixes — feedlot cattle (source-verified re-audit, 2026-11-28)

All claims **source-verified** against current `src/`; no dispatcher probe, no `runtime-probed` claims. Severity per prompt §6, each with exact file/symbol fix and positive/negative regression scenarios.

## FF-F1 — MEDIUM — `beef_feedlot` alias is tool-level, not catalog-level

**Finding.** `src/farmbench/catalog/animals.ts#parseAnimalCatalog:17-46` validates exact ids and rejects duplicates but does not resolve aliases. `src/farmbench/tools/livestock/registry-livestock-sales.ts#canonicalSpeciesId:1361-1376` maps `beef_feedlot`/`feeder_cattle`/`feedlot_cattle` → `feedlot` on the buy/tool path; `calibrated-livestock.ts#CalibratedSpeciesId:27,52-57` has a separate `beef_feedlot` key. The prompt describes a "calibrated alias in the catalog domain."

**Fix.** Document the alias location in `lat.md/catalog-loaders.md`, or add explicit alias resolution in `parseAnimalCatalog` mapping to the same feedlot definition without hiding a distinct choice.
**Positive regression.** `buy_livestock species=beef_feedlot` → a feedlot herd. **Negative regression.** Unknown alias → `UNKNOWN_SPECIES`.

## FF-F2 — MEDIUM — No pre-purchase facility/THI/pen-condition disclosure

**Finding.** Facility capacities are catalog data (`facility_beef_confinement_barn` 600 head/is_cfo true; `facility_beef_open_lot` 1,000 head/is_cfo false, `animals.json:231-250`) bound in `buyLivestock:1582-1610`; heat windows are alerted at `observe-alerts.ts:1784-1788`. No tool returns `facilityId`, `isCfo`, `capacityHead`, `thiBand` or `penCondition` before the agent commits head — `get_herd_guide` (`tools/registry/housing.ts:738-748`) is a housing-economics bulletin only.

**Fix.** Add those fields to `get_livestock_guide`/`get_herd_status` with the seeded THI band from `weatherForRunDay`.
**Positive regression.** Agent sees band/capacity before placing. **Negative regression.** Over-cap/wrong-facility placement rejected with a specific code.

## FF-F3 — MEDIUM — No dedicated mud/cold-pen penalty authority

**Finding.** Heat intake is live (`heatIntakeFactor` at `livestock-tick.ts:236-239`) and generic wet-cold bedding penalties exist (`lat.md/livestock-systems.md`), but no `penMudPenalty` or cold-pen factor tying pen condition to gain/grade was found in the feedlot path.

**Fix.** Add a state-derived `penConditionGainFactor` in `livestock-husbandry.ts`, consume it in `advanceHerdForTick` and publish the band in observation.
**Positive regression.** Moderate pen → full gain. **Negative regression.** Mud/cold pen → lower gain and grade ceiling.

## FF-F4 — LOW — No dedicated pen-cleaning care id

**Finding.** `care.ts#CARE_TASK_SPECS:54-135` has a generic `clean` task; `routine-husbandry.ts#ROUTINE_PROCEDURES:35-89` has no `pen_cleaning` entry for feedlot.

**Fix.** Add a priced `pen_cleaning` routine (or species chore) for `feedlot` with a claim-once guard and a due-work alert.
**Positive regression.** A clean pen clears the penalty. **Negative regression.** Duplicate claim rejected.

## FF-F5 — LOW — No seeded prime-vs-standard cash comparison

**Finding.** The grade ladder is source-live: `beefCarcassGrade:209-243` grades prime/choice/select/standard from weight, ration completeness and health; `grade-discounts.ts` prices haircuts. No fixed-seed two-pen probe was run to show equal-weight higher grade earns more cash — a verification limit.

**Fix.** Add a seeded paired probe asserting prime cash > standard cash at equal weight and that a caller grade label is ignored.
**Positive regression.** Higher grade pays more. **Negative regression.** Caller-supplied grade/price does not change settlement.

## Now-fixed / resolved (not current defects)

- **Stale "phase gain penalty dormant" — RESOLVED as a live path:** `livestock-ration.ts#cattlePhaseGainFactor:138-146` (gap factors 0.8/0.6) is consumed by `livestock-husbandry.ts:356` and `tools/livestock/registry-livestock.ts:614`.
- **Grass-only grade hit is live:** `livestock-processing.ts#beefCarcassGrade:229-239` caps an incomplete ration at `standard`; not a finding.
- **Facility capacity enforcement is live:** 600/1,000 head values bound through `buyLivestock:1582-1610`; only the pre-commit *disclosure* is FF-F2.
- Live and **not** findings: `feedlot` 0–60 cap (`registry-livestock-sales.ts:1316`), grain+hay ration with silage substitute (`livestock-ration.ts:73-77`), 380→650 kg/180 d/FCR 6 curve (`livestock-growth.ts:63-74`), withdrawal/disease sale gate, 210¢/lb graded carcass.
