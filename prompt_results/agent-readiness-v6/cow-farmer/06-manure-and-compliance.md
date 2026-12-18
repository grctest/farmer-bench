# Stage 6 — Manure and compliance

**Verdict: Partially functional.**

Manure application, setbacks, winter rules, storage, hauling, compost and Night fees are wired
with one nutrient authority and a mass-conservation invariant. The MMP/permit side, however, is
effectively unreachable for a cattle-only operation: the 500-AU CFO threshold cannot be reached
under the cattle species caps, and the standard opening already carries a 400-AU swine facility,
so the AU read is dominated by a non-cattle facility the persona does not run.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | `apply_manure` (`src/farmbench/tools/registry/manure.ts#manureToolEntries` order 19, every phase), `activate_pollution_rider` (19.1), `sell_bulk_lot` (19.2); `manage_manure` (`src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries` order 120); `get_mmp_status` is referenced through `validateRegisteredToolReference('get_mmp_status')` in `src/farmbench/engine/observe.ts:3858`, which fails closed if unregistered; waste tools `collect_waste`/`contain_spill` (`src/farmbench/tools/registry/operations.ts` group per docs) | source-verified |
| Reachable | Partial | `apply_manure` needs a field and stored manure; `manage_manure` needs a registered facility for most actions. A cattle-only farm can apply/storage/haul/compost. MMP duties (`initial filing`, annual fee, construction review) require `mmpRequired = effectiveAnimalUnits > 500` (`src/farmbench/engine/manure-management.ts#mmpApplicable` over `MMP_ANIMAL_UNIT_THRESHOLD` 500). With dairy 1.0 AU/head, feedlot 0.6 and beef ≈1.0 (`AU_PER_HEAD_BY_SPECIES`, `housing-grazing.ts`), the cattle caps (40 dairy + 40 beef + 60 feedlot) total ≈116 AU; the standard opening's swine finisher facility contributes 400 AU of design capacity (`facility_swine_finisher_small`, 1,000 head × 0.4) for an effective 400 AU | source-verified (arithmetic) |
| Executed | Pass (code) | `calculateManureNutrients` (`manure-application.ts`) owns N/P/K; `manureSetbackCheck`, `manureWinterSpreadAssessment`, `advanceManureStorageNight` (`manure-storage.ts`) run in the Night manure/waste passes; `apply_manure` handler validates units before writing | source-verified |
| Effective | Partial | Setbacks are "free will with fines": a breach stays committable but halves efficacy and records a violation (`manureSetbackCheck` → `efficacyFactor: 0.5`). The winter ban applies only to liquid CFO manure above 500 AU and a caller variance boolean is ignored (`manureVarianceActive` accepts only a state-issued `emergency_dnr_variance`). At 400 effective AU the winter assessment returns `applicable:false` regardless of snow/frozen ground, so the calibrated winter rule cannot fire on this persona. `SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT` is `'disabled'` (`manure-management.ts:79`), so synthetic N never triggers the NMP threshold | source-verified |
| Observable / recoverable | Pass | `manureReadinessObservation` (`observe.ts:3847`) merges MMP cadence, storage freeboard/days-to-full, windrows, mass ledger and application records, each with an enabling tool (`get_mmp_status`, `manage_manure`, `get_manure_applications`). `manureAlerts` surfaces reconciliation, freeboard, MMP cadence and turn-due state | source-verified |
| Settled / durable | Pass (code) | Applications debit stored kg and credit soil N/P/K in one recorded application (`ManureApplicationRecord`); storage draws consume the herd pool and stored volume together (`removeManureFromPool`, `drawManureFromStorage`); `advanceManureStorageNight` fills only headroom and debits overflow; the Night waste pass charges overdue notice fines once; `assertManureApplicationRecords` + `assertManureStorageState` + `assertManureStorageMassConservation` run from `assertStateInvariants` | source-verified |
| Repeatable / economical | Not re-probed | No run; nutrient-unit reconciliation, fees and overflow observed only in code | not re-probed |

## Full trace

1. **`apply_manure`** (`manure.ts#manureToolEntries`) → validates `manureProfileId` and units
   (`validateManureProfile`, `validateManureApplicationRecordUnits`), runs `manureSetbackCheck`
   and `manureWinterSpreadAssessment`, draws kilograms as one mass debit, applies N/P/K to the
   field soil, appends a `ManureApplicationRecord` with `efficacyFactor`/`setbackBreach`/
   `setbackWarnings`, and returns `applicationRules` as a display-only projection of the same
   authorities.
2. **`manage_manure action=register|status|haul|sell|pile|turn|apply`** →
   `src/farmbench/engine/manure-storage.ts`; `registerManureFacility` prices the facility,
   hauls are capped at `MAX_MANURE_HAULS` per crop year, `haulManure` mints an already-settled
   zero-book-value lot that `sell_bulk_lot` retires without a second cash credit, and compost
   finishes only after `COMPOST_TURNS_REQUIRED` turns and `COMPOST_CURE_DAYS`.
3. **`get_mmp_status` / observation** → `manureManagementStatus` (`manure-management.ts:204`)
   computes `animalUnitCapacity`, `herdAnimalUnits`, `effectiveAnimalUnits`, `mmpRequired`,
   fee quotes, cadence and enforcement flags; `mmpCadenceStatus` publishes P-Index/soil-test/
   anniversary state.
4. **Night**: `advanceManureStorageNight` fills from the herd-pool delta, debits overflow,
   cures compost on `manure.compost`, and `advanceWasteNightTick` accrues uncontained-spill
   liability (capped 50,000 c/tick) and once-per-day notice fines.
5. **Compliance**: `sweepComplianceFilings` / `sweepMmpDeadlines`
   (`src/farmbench/engine/compliance.ts`) post penalties; `complianceRequirements` feeds
   `get_nmp_status` rows with `enablingTool`.
6. **Ledger/NAV**: manure nutrient value moves through soil/inventory, facility value enters
   structures NAV (`manureFacilityNavValueCents`), fees/fines post `fines`/`cash` through
   `postCappedLiabilityOnce`/`payOrAccrue`.

## Findings and leads

- **Medium (F-06-01)**: the 500-AU MMP threshold and the 500-AU liquid-CFO winter ban are
  unreachable for the cattle-only persona under the species caps; the standard opening's
  400-AU swine facility sets the AU read. Either the persona's manure-compliance loop is
  observational only, or the caps/facilities need a cattle-scoped configuration.
- **High (F-06-02, historical lead confirmed in source)**: `SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT`
  remains `'disabled'` (`manure-management.ts:79`, `syntheticNmpThresholdEnforcementStatus`).
  Synthetic N applications cannot trigger NMP enforcement.
- **Low**: `apply_manure` records a setback breach as a violation with 0.5 efficacy rather than
  refusing it; the agent is told `setbackBreach` only after the nutrients are already written.

## Not verified

Nutrient-unit reconciliation, winter rejection and overflow fees were not executed
(`not re-probed`).
