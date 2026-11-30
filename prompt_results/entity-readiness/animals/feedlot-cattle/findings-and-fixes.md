# Findings and fixes — feedlot cattle (renewed analysis, 2026-11-30 current-source trace)

Every claim below is **source-verified** by direct reads of current `src/`; no runtime provider, dispatcher probe or full test suite was run. Severity per prompt §6; each remaining finding has an exact file/symbol fix and positive/negative regression scenarios.

## Still open in current source

## FF-F1 — LOW — `beef_feedlot` alias is tool-level, not catalog-level

**Finding.** `catalog/animals.ts#parseAnimalCatalog` validates exact ids; `registry-livestock-sales.ts#canonicalSpeciesId` maps the feedlot aliases to `feedlot`, and `calibrated-livestock.ts` has a separate key. The prompt describes a catalog-domain alias.

**Fix.** Document the alias location in `lat.md/catalog-loaders.md`, or add explicit alias resolution in `parseAnimalCatalog`.

**Positive regression.** `buy_livestock species=beef_feedlot` yields a feedlot herd. **Negative regression.** An unknown alias returns `UNKNOWN_SPECIES`.

## FF-F2 — MEDIUM — No pre-purchase facility/THI/pen-condition disclosure

**Finding.** Facility capacities (`facility_beef_confinement_barn` 600 / `facility_beef_open_lot` 1,000) are catalog data bound in `buyLivestock`; heat windows are alerted after acquisition. No tool returns `facilityId`, `isCfo`, `capacityHead`, `thiBand` or `penCondition` before the agent commits head.

**Fix.** Add those fields to `get_livestock_guide`/`get_herd_status` with the seeded THI band from `weatherForRunDay`.

**Positive regression.** Agent sees band/capacity before placing. **Negative regression.** Over-cap/wrong-facility placement rejected with a specific code.

## FF-F3 — MEDIUM — No dedicated mud/cold-pen penalty authority

**Finding.** Heat intake is live and generic wet-cold bedding penalties exist, but no `penConditionGainFactor` tying pen condition to gain/grade was found on the feedlot path. `machinery.ts#COLD_WEAR_MULTIPLIER` governs machinery, not pen condition.

**Fix.** Add a state-derived `penConditionGainFactor` in `livestock-husbandry.ts`, consume it in `advanceHerdForTick`, and publish the band in observation.

**Positive regression.** Moderate pen → full gain. **Negative regression.** Mud/cold pen → lower gain and grade ceiling.

## FF-F4 — LOW — No dedicated pen-cleaning care id

**Finding.** `care.ts#CARE_TASK_SPECS` has a generic `clean` task; `ROUTINE_PROCEDURES` has no `pen_cleaning` entry for feedlot.

**Fix.** Add a priced `pen_cleaning` routine (or species chore) for `feedlot` with a claim-once guard and a due-work alert.

**Positive regression.** A clean pen clears the penalty. **Negative regression.** A duplicate claim is rejected.

## FF-F5 — LOW — No seeded prime-vs-standard cash comparison

**Finding.** The grade ladder (`beefCarcassGrade`) and `grade-discounts.ts` are source-live, but no fixed-seed two-pen probe shows equal-weight higher grade earning more cash — a verification limit.

**Fix.** Add a seeded paired probe asserting prime cash > standard cash at equal weight and that a caller grade label is ignored.

**Positive regression.** Higher grade pays more. **Negative regression.** A caller-supplied grade/price does not change settlement.

## Resolved since the prior audit

- **Stale "phase gain penalty dormant" — RESOLVED:** `livestock-ration.ts#cattlePhaseGainFactor` is consumed by `livestock-husbandry.ts:341` and the livestock registry.
- **Grass-only grade cap — RESOLVED:** `livestock-processing.ts#beefCarcassGrade` caps an incomplete ration at `standard` — live, not a defect.
- **Facility capacity enforcement — RESOLVED:** 600/1,000 head values bound through `buyLivestock` (disclosure gap remains FF-F2).
- **THI / early loss / alias normalisation — RESOLVED:** `thiConceptionPenalty` and `gestationLossProbability` take day weather; `normalizeCalibratedSpeciesId` is live on the tick path.

## Verified as current (not findings)

0–60 head cap, grain+hay ration with silage substitute, 380→650 kg/180 d curve, withdrawal/disease sale gate and 210¢/lb graded carcass are live at source.
