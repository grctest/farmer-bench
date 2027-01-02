# Verification

Static re-verification on **2026-12-29** against the current `src/` and `lat.md/` tree. No runtime probe was run.

## Scenario record

- Seed: `pit-audit-2026` (declared for source arithmetic only)
- Ruleset: `standard`
- Opening: 100-head swine herd, no pre-existing manure-storage seam
- Horizon: 365 days (yearIndex 0)

## Source symbol anchors

| Anchor | Exported | Occurrence in source |
|---|---|---|
| `src/farmbench/engine/manure-storage.ts#MANURE_STORAGE_KINDS` | yes | yes |
| `src/farmbench/engine/manure-storage.ts#MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY` | yes | yes |
| `src/farmbench/engine/manure-storage.ts#MAX_MANURE_FACILITIES` | yes | yes |
| `src/farmbench/engine/manure-storage.ts#MAX_COMPOST_WINDROWS` | yes | yes |
| `src/farmbench/engine/manure-storage.ts#MAX_MANURE_HAULS` | yes | yes |
| `src/farmbench/engine/manure-storage.ts#MANURE_KG_PER_LOAD` | yes | yes |
| `src/farmbench/engine/manure-storage.ts#registerManureFacility` | yes | yes |
| `src/farmbench/engine/manure-storage.ts#dailyManureKg` | yes | yes |
| `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight` | yes | yes |
| `src/farmbench/engine/manure-storage.ts#haulManure` | yes | yes |
| `src/farmbench/engine/manure-storage.ts#buildCompostPile` | yes | yes |
| `src/farmbench/engine/manure-storage.ts#turnCompost` | yes | yes |
| `src/farmbench/engine/manure-storage.ts#applyFinishedCompost` | yes | yes |
| `src/farmbench/engine/manure-storage.ts#manureAlerts` | yes | yes |
| `src/farmbench/engine/manure-storage.ts#mmpCadenceView` | yes | yes |
| `src/farmbench/engine/manure-storage.ts#manureReconciliation` | yes | yes |
| `src/farmbench/engine/manure-storage.ts#mmpOverduePenaltyCents` | yes | zero external callers (see stage 6) |
| `src/farmbench/engine/manure-management.ts#MMP_ANIMAL_UNIT_THRESHOLD` | yes | yes |
| `src/farmbench/engine/manure-management.ts#MMP_INITIAL_FILING_FEE_CENTS` | yes | yes |
| `src/farmbench/engine/manure-management.ts#manureManagementAnnualFeeCents` | yes | yes |
| `src/farmbench/engine/manure-management.ts#manureManagementStatus` | yes | yes |
| `src/farmbench/engine/manure-management.ts#mmpCadenceStatus` | yes | yes |
| `src/farmbench/engine/manure-management.ts#mmpCadenceWindow` | yes | yes |
| `src/farmbench/engine/manure-management.ts#manureStorageAnimalUnits` | yes | yes |
| `src/farmbench/engine/waste-system.ts#WASTE_DUTY_REGULATIONS` | yes | yes |
| `src/farmbench/engine/waste-system.ts#wasteCollectionDue` | yes | yes |
| `src/farmbench/engine/waste-system.ts#deadStockDeadlineHours` | yes | yes |
| `src/farmbench/engine/waste-system.ts#pollutionLiabilityCents` | yes | yes |
| `src/farmbench/engine/waste-system.ts#manureStorageSafe` | yes | yes |
| `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` | yes | yes |
| `src/farmbench/engine/waste-system.ts#chargeWasteDuty` | yes | yes |
| `src/farmbench/engine/waste-system.ts#noticeFineCents` | yes | yes |
| `src/farmbench/engine/manure-application.ts#MANURE_PROFILE_BANDS` | yes | yes |
| `src/farmbench/engine/manure-application.ts#MANURE_SETBACK_M` | yes | yes |
| `src/farmbench/engine/manure-application.ts#MANURE_SETBACK_FT` | yes | yes |
| `src/farmbench/engine/manure-application.ts#MANURE_WINTER_RULES` | yes | yes |
| `src/farmbench/engine/manure-application.ts#manureSetbackCheck` | yes | yes |
| `src/farmbench/engine/manure-application.ts#manureSetbackMetres` | yes | yes |
| `src/farmbench/engine/manure-application.ts#manureWinterSpreadAssessment` | yes | yes |
| `src/farmbench/engine/manure-application.ts#manureVarianceActive` | yes | yes |
| `src/farmbench/engine/manure-application.ts#issueManureVariance` | yes | yes |
| `src/farmbench/engine/manure-application.ts#calculateManureNutrients` | yes | yes |
| `src/farmbench/engine/soil-amendments.ts#applySoilAmendment` | yes | yes |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes |
| `src/farmbench/engine/state/invariants-extra.ts#assertManureStorageState` | yes | yes |
| `src/farmbench/engine/finance-system.ts#createFinanceSystem` | yes | yes |
| `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight` | yes | yes |
| `src/farmbench/engine/compliance.ts#sweepMmpDeadlines` | yes | yes |
| `src/farmbench/engine/compliance.ts#complianceRequirements` | yes | yes |
| `src/farmbench/engine/scoring-nav-helpers.ts#manureFacilityNavValueCents` | yes | yes |
| `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries` | yes | yes |
| `src/farmbench/tools/registry/manure.ts#manureToolEntries` | yes | yes |
| `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | yes | yes |

## Source files cited

- `src/farmbench/engine/manure-storage.ts` — present
- `src/farmbench/engine/manure-management.ts` — present
- `src/farmbench/engine/manure-application.ts` — present
- `src/farmbench/engine/waste-system.ts` — present
- `src/farmbench/engine/soil-amendments.ts` — present
- `src/farmbench/engine/compliance.ts` — present
- `src/farmbench/engine/finance-system.ts` — present
- `src/farmbench/engine/finance/structure-wear-night.ts` — present
- `src/farmbench/engine/finance/lending-night.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/scoring-nav-helpers.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/engine/state/manure-invariants.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry/manure.ts` — present
- `src/farmbench/tools/registry/manure-storage.ts` — present
- `src/farmbench/tools/registry/compliance.ts` — present
- `src/farmbench/tools/registry/operations.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/environmental-systems.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/livestock-systems.md` | yes |
| `lat.md/nutrient-herd-detail.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/invariants.md` | yes |
| root `README.md` | yes |
| root `CHANGELOG.md` | yes |

## Committed-artifact checks (not executed)

- `tests/unit/engine/manure-storage.test.ts` — fill, overflow fine, haul, export, 3-turn cure, alerts and invariant cases (`committed-artifact`).
- `tests/unit/tools/manure-schema-and-invariant.test.ts` — closed schema, ignored-arg policy and declared-args dispatch (`committed-artifact`).
- `tests/unit/manure-fixes-gates.test.ts`, `tests/unit/manure-fixes-settlement.test.ts`, `tests/manure-compliance.test.ts` — cited for coverage only (`committed-artifact`).

## Result

- Anchors checked: 56
- Missing anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- Runtime probes: 0
- Overall verdict: **Partially functional** (source-only)
## Post-implementation verification (2027-01-02)

Commands run (narrow, file-scoped):

| Command | Result |
|---|---|
| `bun test tests/unit/engine/manure-storage.test.ts` | 13 pass, 0 fail |
| `bun test tests/unit/tools/manure-schema-and-invariant.test.ts` | 8 pass, 0 fail |
| `bun test tests/unit/entity-readiness/manure-pit.test.ts` | 16 pass, 0 fail (new PIT-01…PIT-11 regressions) |
| `bunx biome check --write tests/unit/entity-readiness/manure-pit.test.ts` | clean |

New regression file: `tests/unit/entity-readiness/manure-pit.test.ts` (16 tests covering PIT-01…PIT-11, including the negative cases: timely filing not penalised, clean-state waste duty, undeclared arg rejection, repeat repair refusal, discarded windrow preservation).

Shared-tree note: `bun test tests/unit/manure-fixes-gates.test.ts` reports 2 pre-existing failures (`[livestock] herd H-DAIRY exceeds species housing cap (100 > 40)`) from an unrelated 100-head dairy fixture; the file is outside this report's scope and the failures do not touch the pit paths.

Overall verdict after implementation: **Implemented and verified** (the three original material gaps and the eight low/medium gaps are closed and tested).
