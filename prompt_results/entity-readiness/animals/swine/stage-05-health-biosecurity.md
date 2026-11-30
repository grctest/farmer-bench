# Stage 5 — Health and biosecurity (swine, rerun3)

Verified current: treatments, withdrawals, DON feed-refusal and quarantine flags persist and gate sale. The formerly-High ASF/PRRS reportable-disease gap is now resolved. One Medium gap remains (SW-06). Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Treatment / withdrawal | `livestock-health.ts#recordTreatment`, `#withdrawalTicksRemaining`; consumed by `livestock-sale-gate.ts` | source-verified | pass |
| DON refusal | `livestock-health.ts#feedHazardHealthFactor` | source-verified | pass |
| ASF/PRRS standstill + trace-back | `livestock-reportable.ts#orderStandstill/#SWINE_REPORTABLE_PATHOGENS`, `calibrated-livestock.ts#asfSwine` (3 mi, 30 d), `registry-livestock-followups.ts#reportDiseaseFollowup`, `livestock-sale-gate.ts#STANDSTILL_BLOCK` | source-verified | RESOLVED (was SW-01) |
| Generic arrival standstill | `livestock-husbandry.ts#arrivalStandstill` | source-verified | pass |
| Bought-in quarantine tool | only `herd.disease.quarantined` + lot quarantine | source-verified | SW-06 |

## Full trace

- **Tool/action:** `manage_livestock action:treat`, `action:report_disease` (alias `reportable_disease`), `action:standstill_status`.
- **Handler:** `reportDiseaseFollowup` requires a seeded live outbreak or evidence artifact (`fromLiveOutbreak`/`evidenceArtifactId`); callers cannot self-certify clean; `orderStandstill` derives days/radius from calibrated constants, ignoring caller `standstillDays`.
- **Night caller:** `livestock-disease.ts#advanceHerdDisease` advances natural disease; `livestock-tick.ts` calls it.
- **Persisted state/invariants:** `herd.disease.pathogen/daysRemaining/standstillRadiusMiles/quarantined`; sale gate reads persisted zone distance (`persistedZoneDistanceMiles`).
- **Observation/ledger:** deadlines in `buildObservation`; blocked sales post nothing.

## Findings / now-fixed

- SW-06 (Medium): no dedicated bought-in quarantine action with a bounded deadline.
- Now-fixed: **SW-01 resolved** — reportable ASF/PRRS standstill, 3-mile radius and 30-day trace-back lock are live and sale-blocking; prior "absent" claim is historical.

## Renewal (current source, 2026-11-30)

**Stage 5 — Health and biosecurity (swine, rerun3)** is **mostly functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `canonicalSpeciesId`, `buyLivestock`, `SPECIES_RATIONS`, `BREEDING_WINDOWS`, `livestock-reportable.ts#orderStandstill`, `livestock-sale-gate.ts#livestockSaleGate`, `cullClassForHerd`, `buildObservation`, `runTick`, `assertStateInvariants`. Mostly functional: SW-06 has no dedicated bought-in quarantine tool with a deadline. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
