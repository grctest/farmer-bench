# Stage 5 — Health and shearing

Vaccination, FEC-directed drench, herd-work weigh/drench and shearing are live; both shearing paths share one annual gate but neither produces the full advertised relief/saleable lot. Evidence: **source-verified**. Findings: F12-02, F12-03.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `animalCareToolEntries`, parasite/ herd-work tools |
| Reachable | Pass | sheep herd, cash, FEC evidence |
| Executed | Pass | `handleParasiteActions`, `runDrenchDecision`, both shear paths write state |
| Effective | Partial | relief unreachable via `shear_wool` (F12-02); wool lot missing via `husbandry_task shear` (F12-03) |
| Observable | Pass | `programme_status`, vaccine cold chain, care status |
| Settled/durable | Pass | one WOOL lot per year from `shearWool`; care stamps from `husbandry_task shear` |
| Repeatable | Pass | shared `woolLastShearYearIndex` annual gate blocks double clipping |

## Complete trace

- **Public tool / schema:** `husbandry_task vaccinate|shear`, `manage_livestock treat|fec_test|drench|programme_status`, `manage_herd_work weigh|drench`, `shear_wool`.
- **Registration / predicate:** `registry/animal-care.ts#animalCareToolEntries`, `tools/livestock/registry-livestock-parasites.ts#handleParasiteActions`, `registry/herd-work.ts`.
- **Handler:** `animal-care.ts:496` calls `recordCareTask` for all `husbandry_task`; wool branch at :542-569 credits `productUnits` only (F12-03). `shearWool` at animal-enterprises.ts:232-276 mints a WOOL lot but writes no care stamp (F12-02).
- **Engine mutation:** `shearReliefActive` (livestock-husbandry.ts:1616, used at :224/:411/:436) reads `care.lastShear*`; `shearingYield`, `woolGradeForHerd`, `livestockProductLotAmounts` price the lot.
- **Scheduler / Night:** `advanceHerdWorkNight`, `advanceSpeciesChoresNight` handle drench/chore sessions.
- **Persisted state / invariants:** WOOL inventory lot, care records, treatment/withdrawal records; `assertLivestock`.
- **Observation / alert:** `programme_status`, care status; shear result publishes `woolLb`, `heatRelief` but no enabling tool (F12-03).
- **Ledger / NAV:** wool lot value enters inventory/NAV once; no double mint due to annual gate.
- **Source symbols:** `animal-enterprises.ts#shearWool:232`, `#livestockProductLotAmounts`; `livestock-husbandry.ts#shearReliefActive:1616/#shearingYield`; `care.ts#recordCareTask:368/416`; `animal-care.ts:496,542-569,731-738`.
- **Evidence class:** source-verified.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
