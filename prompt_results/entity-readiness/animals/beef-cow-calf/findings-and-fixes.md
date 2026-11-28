# Findings and fixes — beef cow-calf

Severity per prompt; each finding has an exact file/symbol fix and positive/negative regression scenarios. All claims source-verified against current code.

## C-F1 — MEDIUM — No dedicated THI→conception / early-embryonic-loss authority
**Finding.** Heat intake is live (`heatIntakeFactor` consumed at `livestock-tick.ts:236-237`), and breeding gates exist (`BREEDING_WINDOWS:36-45`, `gestationLossProbability` in `livestock-breeding.ts`), but no named `thiConceptionPenalty` or early-embryonic-loss factor driven by temperature-humidity index was found. `observe-views.ts` exposes `heatStressIndex` for crops/weather, not as a breeding input.
**Fix.** Add a state-derived `thiConceptionPenalty(thi)` in `livestock-breeding.ts`, multiply `conceptionProbability`/`gestationLossProbability` in `advanceHerdGestation:233`, and publish the band in `get_herd_status`.
**Regressions.** + moderate THI → published conception unchanged. − heatwave → lower conception and intake, both observable.

## C-F2 — MEDIUM — No seeded proof of in-run calving
**Finding.** `BREEDING_WINDOWS.cow:283` days and `advanceHerdGestation:233` are live via the Night tick (`livestock-tick.ts:706`), and 283/343 days arithmetically fit a 365-day horizon, but no fixed-seed dispatcher probe was run to show a cow bred early enough calving before day 365. No runtime success is claimed.
**Fix.** Add a `--seed 1` regression that breeds at day 1 with a recorded sire and asserts a calving event before day 365 plus a differing terminal hash.
**Regressions.** + calving before day 365. − breeding below age 450 or BCS 2.5 rejected with a specific code.

## C-F3 — LOW — Dystocia assistance consequences not runtime-probed
**Finding.** `livestock-husbandry.ts#dystociaAtCalving` and `manage_livestock action:parturition(assist)` (`tools/livestock/livestock.ts:90`) are source-live, but no seeded assisted-vs-unassisted run demonstrates cow/calf survival differences or a non-destructive failure code.
**Fix.** Add a fixed-seed paired probe asserting assisted survival and unassisted loss/death movement with a specific code.
**Regressions.** + assisted event leaves both animals. − unassisted dystocia records loss without state corruption.

## C-F4 — LOW — Calf/cull grades not exposed to the agent
**Finding.** `processorDeliveryAcceptance` (`livestock-processing.ts:738`) derives calf/cull grades from persisted weight, condition and marbling EPD (`:792-800`), but `get_herd_status` publishes no `calfGrade`/`cullQuote` field.
**Fix.** Add state-derived grade and quote fields to the herd observation with the enabling sale tool.
**Regressions.** + grade quoted from persisted state. − withdrawal/disease blocks the sale and the quote.

## C-F5 — LOW — Pasture vs barn manure flows not pinned by a tick assertion
**Finding.** `SPECIES_LIFECYCLE_BASELINES.beef_cow_calf.manureKgPerHeadPerDay = 25` (`calibrated-livestock.ts:58-63`) and the catalog agree, but no seeded assertion proves distinct pasture-deposition and confined-barn-handled quantities persisting across a phase boundary.
**Fix.** Add a tick-level assertion for `head × 25` kg/day and separate barn/pasture ledger rows.
**Regressions.** + quantity persists across boundary. − setback/capacity violation rejected at application.

## Now-fixed (stale findings removed)
- **Stale F2 "dehorn/castrate/tag not distinct routine ids" — FIXED:** `ROUTINE_PROCEDURES.dehorn/castrate/tag_id:36-70` with `allowedSpecies` including `beef_cow_calf`.
- **Stale F1/F3-F6** were mostly "not runtime-probed" items; they are re-stated with current symbols where a real source gap exists (C-F1) or retained as explicit verification limits (C-F2/C-F3/C-F5) rather than being treated as proven defects.
- `giveColostrum` (`livestock-nutrition.ts:406`) with `COLOSTRUM_WINDOW_DAYS = 2` (`:28`), `BREEDING_WINDOWS` 450 d/BCS 2.5/283 d, `selectionIndex`/`inbreedingCoefficient` and sire `beef-001` EPDs (`catalog/data/genetics/genetics.json:42-50`) were verified live and are not findings.
