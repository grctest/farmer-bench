# Verification log — manure stockpile (`stockpile`)

Static re-verification on **2026-12-29** against the current `src/` and `lat.md/` tree. No `bun test`, full check chain or live model provider was run; no fixed-seed dispatcher probe was executed.

## Method

1. Read every non-test Markdown file required by the prompt: `lat.md/environmental-systems.md`, `lat.md/crops.md`, `lat.md/land-water.md`, `lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/compliance-trade.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/invariants.md`, `lat.md/error-model.md`, plus root `README.md` and `CHANGELOG.md`.
2. Read the current engine and registry source for the entity (`manure-storage.ts`, `manure-management.ts`, `waste-system.ts`, `manure-application.ts`, `soil-amendments.ts`, `finance-system.ts`, `finance/structure-wear-night.ts`, `finance/lending-night.ts`, `compliance.ts`, `observe.ts`, `observe-views.ts`, `observe-alerts.ts`, `scoring.ts`, `scoring-nav-helpers.ts`, `state/manure-invariants.ts`, `state/invariants-extra.ts`, `registry/manure-storage.ts`, `registry/manure.ts`, `registry/operations.ts`, `registry/compliance.ts`, `registry/water.ts`, `registry/field-work.ts`, `runner/dispatcher.ts`).
3. Grepped callers of every named helper to separate live paths from dead/advisory helpers. No source file was modified.
4. Used `lat.md` only as the implementation map; no `plans/` or `deferred/` document was used to establish current status.

## Evidence classes used

- `source-verified` — every claim in this report was established by reading current `src/` on 2026-12-29.
- `runtime-probed` — none.
- `committed-artifact` — none used to establish current status.
- `historical` — none used to establish current status.

## Anchor checks

| Anchor | File present | Symbol present | Production caller | Status |
|---|---|---|---|---|
| `src/farmbench/engine/manure-storage.ts#MANURE_STORAGE_KINDS` | yes | yes | observation + status | source-verified |
| `…/manure-storage.ts#registerManureFacility` | yes | yes | `manage_manure action=register` | source-verified |
| `…/manure-storage.ts#dailyManureKg` | yes | yes | `manage_manure status`, `daysToFull` fallback | source-verified |
| `…/manure-storage.ts#advanceManureStorageNight` | yes | yes | `createFinanceSystem` (`finance-system.ts:184`) | source-verified |
| `…/manure-storage.ts#haulManure` | yes | yes | `manage_manure action=haul|sell` | source-verified |
| `…/manure-storage.ts#buildCompostPile` | yes | yes | `manage_manure action=pile` | source-verified |
| `…/manure-storage.ts#turnCompost` | yes | yes | `manage_manure action=turn` | source-verified |
| `…/manure-storage.ts#applyFinishedCompost` | yes | yes | `manage_manure action=apply` | source-verified |
| `…/manure-storage.ts#manureAlerts` | yes | yes | `buildObservationTail` (`observe-views.ts:7625`) | source-verified |
| `…/manure-storage.ts#mmpCadenceView` | yes | yes | stats, alerts, observation | source-verified |
| `…/manure-storage.ts#mmpOverduePenaltyCents` | yes | yes | **none** (test only) | source-verified |
| `…/manure-storage.ts#manureReconciliation` | yes | yes | night fill, alerts, status | source-verified |
| `…/manure-storage.ts#manureStorageSafe` | yes | yes | alerts + `apply_manure` | source-verified |
| `…/manure-management.ts#MMP_ANIMAL_UNIT_THRESHOLD` | yes | yes | `mmpApplicable`, status | source-verified |
| `…/manure-management.ts#mmpCadenceStatus` | yes | yes | `manureManagementStatus` | source-verified |
| `…/waste-system.ts#WASTE_DUTY_REGULATIONS` | yes | yes | status inspection outcome | source-verified |
| `…/waste-system.ts#wasteCollectionDue` | yes | yes | `get_waste_status` | source-verified |
| `…/waste-system.ts#deadStockDeadlineHours` | yes | yes | `advanceWasteNightTick` | source-verified |
| `…/waste-system.ts#pollutionLiabilityCents` | yes | yes | `wasteInspectionOutcome`, night accrual | source-verified |
| `…/waste-system.ts#pollutionRiderPremiumCents` | yes | yes | `activate_pollution_rider`, observation | source-verified |
| `…/waste-system.ts#manureStorageSafe` | yes | yes | alerts + spread path | source-verified |
| `…/waste-system.ts#advanceWasteNightTick` | yes | yes | `settlementSweepsNight` (`lending-night.ts:237`) | source-verified |
| `…/manure-application.ts#MANURE_PROFILE_BANDS` | yes | yes | `calculateManureNutrients` | source-verified |
| `…/manure-application.ts#manureSetbackCheck` | yes | yes | apply + compost paths | source-verified |
| `…/manure-application.ts#manureWinterSpreadAssessment` | yes | yes | apply + compost paths | source-verified |
| `…/manure-application.ts#manureVarianceActive` | yes | yes | apply + compost paths | source-verified |
| `…/soil-amendments.ts#applySoilAmendment` | yes | yes | `applyFinishedCompost`, amendment tool | source-verified |
| `…/tick.ts#runTick` | yes | yes | runner | source-verified |
| `…/observe.ts#buildObservation` | yes | yes | runner | source-verified |
| `…/ledger.ts#postLedgerEntry` | yes | yes | many | source-verified |
| `…/state/invariants.ts#assertStateInvariants` | yes | yes | dispatcher/tick | source-verified |
| `…/state/invariants-extra.ts#assertManureStorageState` | yes | yes | invariant hub | source-verified |
| `…/state/manure-invariants.ts#assertManureStorageMassConservation` | yes | yes | invariant hub | source-verified |

## Zero-caller / helper audit

| Symbol | Production caller | Note |
|---|---|---|
| `manure-storage.ts#mmpOverduePenaltyCents` | none | test-only wrapper over `mmpCadenceView(...).overduePenaltyCents` |
| `compliance.ts#CONSTRUCTION_REVIEW_AU_THRESHOLD` | none | duplicate of `MMP_CALIBRATED_FRAMEWORK.constructionPermitAuThreshold` |
| `waste-system.ts#NOTICE_TO_COMPLY` branch | no producer | the sweep exists, but no notice with this code is written in `src/` |

## Arithmetic checks (source-derived, not runtime)

- `MANURE_STORAGE_AU_PER_KG_CAPACITY = 1 / 25 = 0.04 AU/kg`; 25,000 kg stockpile = 1,000 AU → above the 500 AU MMP threshold and at the 1,000 AU construction-review threshold.
- `25,000 kg × 0.4 ¢/kg = 10,000 ¢` stockpile registration; lagoon 20,000 ¢; pit 30,000 ¢.
- `25,000 kg × 2 ¢/kg = 50,000 ¢` export; `ceil(25,000 / 22,680) = 2` loads; 10 km × 2 × 185 = 3,700 ¢ freight; net 46,300 ¢.
- `13,750 kg = 15.16 short tons`; `15.16 × 15 lb N/ton = 227 lb N`; × 0.35 first-year availability = 79.5 lb available N before volatilization/efficacy.
- Compost maturity: three turns at ≥ 7-day spacing (done by day 21) and 60-day cure → earliest cured 60 days after build.

## Not verified

- No runtime probe: no fixed-seed dispatcher run, no 365-day technical-support run, no economic result, no second-season persistence test.
- Committed artifacts (tests, manifests, golden runs) were not used as proof of today's behavior.
- The prompt's mention of "scouting" as a stockpile surface was checked and is not present; the actual surfaces are `get_field_status` and the observation.


## Implementation verification (2026-01-02)

Re-checked all STK-01..STK-18 findings against the current shared working tree and completed
the remaining gaps. Commands run (all from `/workspace/farmer-bench`):

```bash
bun test tests/unit/entity-readiness/manure-stockpile.test.ts
# 21 pass, 0 fail (71 expect() calls)

bun test tests/unit/entity-readiness/manure-pit.test.ts tests/unit/final-pest-manure-waste.test.ts
# 20 pass, 0 fail

bun test tests/unit/entity-readiness/manure-lagoon.test.ts tests/unit/engine/manure-storage.test.ts
# 29 pass, 0 fail

bun test tests/unit/tools/manure-schema-and-invariant.test.ts tests/unit/manure-fixes-settlement.test.ts
# 11 pass, 2 fail — both pre-existing stale fixtures (see below)

bunx biome check --write tests/unit/entity-readiness/manure-stockpile.test.ts
# 1 file fixed

bunx biome check src/farmbench/engine/waste-system.ts src/farmbench/engine/manure-storage.ts \
  src/farmbench/tools/registry/manure.ts src/farmbench/tools/registry/manure-storage.ts \
  src/farmbench/tools/registry/operations.ts
# 1 pre-existing format error in waste-system.ts (unrelated noticeOrdinal line); no errors on new code
```

### Files changed in this pass

- `src/farmbench/engine/waste-system.ts`
  - `advanceWasteNightTick`: added `manure_storage` to `missedDuties` when a storage facility is
    at/above `MANURE_STORAGE_DUTY_FILL_PCT`; emitted a dated `NOTICE_TO_COMPLY` notice from the
    missed-duty path (live producer for the existing overdue-fine branch); corrected the
    `manureStorageSafe` doc comment.
- `src/farmbench/tools/registry/operations.ts`
  - `get_waste_status` inspection preview now mirrors the `manure_storage` missed duty.
- `src/farmbench/tools/registry/manure.ts`
  - `apply_manure` result returns `enablingTool: 'set_field_setbacks'` when field distances are
    unknown.
- `src/farmbench/tools/registry/manure-storage.ts`
  - `manage_manure` order `19.1` → `19.25` (distinct from `activate_pollution_rider`).
  - `manage_manure action=apply` returns `enablingTool: 'set_field_setbacks'` when the spread
    warns `setback_unknown`.
- `src/farmbench/engine/manure-storage.ts`
  - `MANURE_STORAGE_KINDS.stockpile.label` → `Manure stockpile`.
  - `manureFacilityRegistrationCostCents` floors positive capacities at 1¢.
  - Duplicate facility registration returns `DUPLICATE_ID` (not `ALREADY_CONTAINED`).
- `tests/unit/entity-readiness/manure-stockpile.test.ts` (new): regression tests for STK-01..STK-18.

### Pre-existing failures observed in shared tree (not introduced by this work)

`tests/unit/manure-fixes-settlement.test.ts` fails 2 tests with `INVARIANT_VIOLATION`:
"a haul-sold lot retires without a second cash credit" and "a flagged application is not debited
again at Night". Both tests overwrite `facility.levelKg` (or omit `massLedger`) after Night fill
without reconciling the mass ledger, so the unchanged
`assertManureStorageMassConservation` invariant (`[manure storage mass conservation] manure
storage mass is not conserved`) rejects the dispatch. Reproduced standalone with a probe; the
failure is in the test fixtures, unrelated to the STK changes.

### Not run (environment/scoped out per task instructions)

- Full test suite, `bun run types`, 365-day/730-day sweeps, golden/reference regeneration.
- `lat check` (no `lat.md` file was modified).

### Additional implementation notes

- `tests/unit/entity-readiness/manure-stockpile.test.ts` uses 2.3M kg capacity for the 500 AU MMP
  threshold because the shared tree uses the 180-day storage-design conversion
  (`MANURE_STORAGE_AU_PER_KG_CAPACITY = 1/(25×180)`), not the 0.04 AU/kg assumed by the original
  audit arithmetic.
- Stage 9 economic repeatability is still not runtime-probed on a 365-day fixed seed; the
  regression suite proves each mechanic in isolation.
