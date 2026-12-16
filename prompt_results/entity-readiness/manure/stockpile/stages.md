# Stages: manure stockpile

All rows `source-verified`. No runtime probe. Delta from the pit audit: `MANURE_STORAGE_KINDS.stockpile` overflow fine 8,000c (`src/farmbench/engine/manure-storage.ts:89-93`); cost 0.4c/kg (`:318-323`).

| # | Stage | Evidence | Verdict |
|---|---|---|---|
| 1 | Identity and registration | Kind row priced by `manureFacilityRegistrationCostCents`; `registerManureFacility` (`:326-420`); `MAX_MANURE_FACILITIES = 12` (`:111`) | Pass |
| 2 | Daily generation and storage | `dailyManureKg` (`:528`) + `advanceManureStorageNight` (`:559`, called `finance-system.ts:186`); headroom fill, capacity clamp, 8,000c overflow fine once per episode (`:585-630`) | Pass |
| 3 | Hauling, composting, land return | `haulManure` (`:747`), `buildCompostPile`/`turnCompost` (`:862`, `:936`), `applyFinishedCompost` (`:985`) → `applySoilAmendment`; 24 hauls/year | Pass |
| 4 | Compliance and deadlines | MMP 500 AU (`manure-management.ts:17`), 25,000c filing, 15c/AU annual band (`:19-25`, `:328-340`), `mmpCadenceStatus` (`:152`) | Pass |
| 5 | Application gates and setbacks | `manureSetbackCheck`, `manureWinterSpreadAssessment`, state variance only (`manure-application.ts`); nutrients via `applyNutrients` (`soil.ts`) | Pass |
| 6 | Live path versus advisory | `advanceManureStorageNight` live at `finance-system.ts:186`; single generation authority `manureReconciliation` (`:447`) | Pass |
| 7 | Observation and alerts | `manureAlerts` (`:1169`), `mmpCadenceView`, `wasteCollectionDue`; **no field-scout facility read** (F-02) | Partial |
| 8 | Failure modes and recovery | Overflow notice/fine, missed collection, dead stock deadline, setback/winter violations, caller nutrient values ignored | Pass |
| 9 | Profit, invariants and repeatability | Mass conservation ±1 kg (`state/manure-invariants.ts`); **hardcoded 12/12/24 caps** (F-01); no 365-day run | Not verifiable |

## Notes

- The stockpile is the cheapest capacity per kg and the smallest overflow fine, so an economic choice between kinds is real but unproven source-only.
- Levels, marks, windrows and hauls persist as bounded `extendedSystems` seams.
