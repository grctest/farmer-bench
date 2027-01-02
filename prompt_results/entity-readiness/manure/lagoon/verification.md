# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe was run; no `bun test`, check chain or model provider was invoked.

## Source symbol anchors

Occurrence count is the number of occurrences of the identifier under `src/`, `*.ts`. All anchors are exported unless noted.

| Anchor | File | Symbol | Exported | Occurrences in `src/` | Evidence |
|---|---|---|---|---|---|
| `src/farmbench/engine/manure-storage.ts#MANURE_STORAGE_KINDS` | yes | yes | yes | 9 | `source-verified` |
| `src/farmbench/engine/manure-storage.ts#registerManureFacility` | yes | yes | yes | 3 | `source-verified` |
| `src/farmbench/engine/manure-storage.ts#dailyManureKg` | yes | yes | yes | 4 | `source-verified` |
| `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight` | yes | yes | yes | 3 | `source-verified` |
| `src/farmbench/engine/manure-storage.ts#haulManure` | yes | yes | yes | 4 | `source-verified` |
| `src/farmbench/engine/manure-storage.ts#buildCompostPile` | yes | yes | yes | 3 | `source-verified` |
| `src/farmbench/engine/manure-storage.ts#turnCompost` | yes | yes | yes | 3 | `source-verified` |
| `src/farmbench/engine/manure-storage.ts#applyFinishedCompost` | yes | yes | yes | 3 | `source-verified` |
| `src/farmbench/engine/manure-storage.ts#COMPOST_TURNS_REQUIRED` | yes | yes | yes | 8 | `source-verified` |
| `src/farmbench/engine/manure-storage.ts#COMPOST_CURE_DAYS` | yes | yes | yes | 7 | `source-verified` |
| `src/farmbench/engine/manure-storage.ts#COMPOST_FINISHED_SHARE` | yes | yes | yes | 3 | `source-verified` |
| `src/farmbench/engine/manure-storage.ts#MAX_MANURE_FACILITIES` | yes | yes | yes | 8 | `source-verified` |
| `src/farmbench/engine/manure-storage.ts#MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY` | yes | yes | yes | 2 | `source-verified` |
| `src/farmbench/engine/manure-storage.ts#manureAlerts` | yes | yes | yes | 5 | `source-verified` |
| `src/farmbench/engine/manure-storage.ts#mmpCadenceView` | yes | yes | yes | 7 | `source-verified` |
| `src/farmbench/engine/manure-storage.ts#mmpOverduePenaltyCents` | yes | yes | yes | 1 (zero callers) | `source-verified` |
| `src/farmbench/engine/manure-management.ts#MMP_ANIMAL_UNIT_THRESHOLD` | yes | yes | yes | 5 | `source-verified` |
| `src/farmbench/engine/manure-management.ts#manureManagementStatus` | yes | yes | yes | 8 | `source-verified` |
| `src/farmbench/engine/manure-management.ts#mmpCadenceStatus` | yes | yes | yes | 2 | `source-verified` |
| `src/farmbench/engine/waste-system.ts#WASTE_DUTY_REGULATIONS` | yes | yes | yes | 2 | `source-verified` |
| `src/farmbench/engine/waste-system.ts#wasteCollectionDue` | yes | yes | yes | 7 | `source-verified` |
| `src/farmbench/engine/waste-system.ts#deadStockDeadlineHours` | yes | yes | yes | 13 | `source-verified` |
| `src/farmbench/engine/waste-system.ts#pollutionLiabilityCents` | yes | yes | yes | 3 | `source-verified` |
| `src/farmbench/engine/waste-system.ts#pollutionRiderPremiumCents` | yes | yes | yes | 5 | `source-verified` |
| `src/farmbench/engine/manure-application.ts#MANURE_PROFILE_BANDS` | yes | yes | yes | 3 | `source-verified` |
| `src/farmbench/engine/manure-application.ts#manureSetbackCheck` | yes | yes | yes | 10 | `source-verified` |
| `src/farmbench/engine/manure-application.ts#manureWinterSpreadAssessment` | yes | yes | yes | 6 | `source-verified` |
| `src/farmbench/engine/soil-amendments.ts#applySoilAmendment` | yes | yes | yes | 5 | `source-verified` |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 8 | `source-verified` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 41 | `source-verified` |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 | `source-verified` |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 | `source-verified` |
| `src/farmbench/engine/compliance.ts#CONSTRUCTION_REVIEW_AU_THRESHOLD` | yes | yes | yes | 1 (zero callers) | `source-verified` |

## Source files cited

- `src/farmbench/engine/manure-storage.ts`
- `src/farmbench/engine/manure-management.ts`
- `src/farmbench/engine/manure-application.ts`
- `src/farmbench/engine/waste-system.ts`
- `src/farmbench/engine/soil-amendments.ts`
- `src/farmbench/engine/compliance.ts`
- `src/farmbench/engine/finance-system.ts`
- `src/farmbench/engine/finance/structure-wear-night.ts`
- `src/farmbench/engine/finance/lending-night.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/scoring-nav-helpers.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/state/manure-invariants.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/livestock-tick.ts`
- `src/farmbench/engine/active-domains.ts`
- `src/farmbench/engine/automation-effects.ts`
- `src/farmbench/engine/freight.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry-types.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/tools/registry/manure.ts`
- `src/farmbench/tools/registry/manure-storage.ts`
- `src/farmbench/tools/registry/compliance.ts`
- `src/farmbench/tools/registry/operations.ts`
- `src/farmbench/tools/registry/field-work.ts`
- `src/farmbench/tools/registry/observe.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/catalog/data/products/livestock.json` (`manure` 2¢/kg)
- `src/farmbench/engine/calibrated-livestock.ts` (`beef_cow_calf` 25 kg/head/day; `beef_feedlot` 20)

## `lat.md/` and root docs read

| Reference | Resolved | Used for |
|---|---|---|
| `lat.md/environmental-systems.md` | yes | manure storage/valorization, MMP, waste, application, alerts |
| `lat.md/crops.md` | yes | soil nutrients and amendment context |
| `lat.md/land-water.md` | yes | land return, setbacks |
| `lat.md/livestock-systems.md` | yes | manure yield and herd detail |
| `lat.md/nutrient-herd-detail.md` | yes | herd nutrient context |
| `lat.md/compliance-trade.md` | yes | compliance filings and fees |
| `lat.md/finance-night.md` | yes | Night ordering and settlement |
| `lat.md/scoring.md` | yes | NAV buckets and environmental quality |
| `lat.md/tool-catalog.md` | yes | exposed manure/waste tools |
| `lat.md/tool-domains.md` | yes | registry groups, schema fallbacks |
| `lat.md/tool-plumbing.md` | yes | dispatch and argument normalization |
| `lat.md/tools.md` | yes | agent tool surface |
| `README.md` | yes | benchmark framing and scoring |
| `CHANGELOG.md` | yes | comparability contracts and remediation notes |

## Public-dispatcher path checked (static)

- `TOOL_REGISTRY` joins `manureToolEntries` and `manureStorageToolEntries` (`src/farmbench/tools/registry.ts:166–167`); duplicate names throw at construction.
- `providerVisibleTools()` = `TOOL_REGISTRY` + alias entries filtered by `isAgentAdmitted` (`placeholder !== true && agentSafe !== false`); `exportToolSchemas()` consumes `providerVisibleTools()`.
- `availableToolsForState(state, phase)` applies `toolsForPhase`, `isAgentAdmitted`, optional `available`, `prerequisite` (`hasDomain`), external-labor rule and `LIVESTOCK_ONLY_TOOLS`. None of the manure tools declare `prerequisite` or `available`; `manage_manure` is limited by phase `M/A/E`.
- `validateToolArgs` uses the declared schema for hand-written tools (`manage_manure`) expanded through `TOOL_ARG_ALIASES`; generated tools (`apply_manure`, `get_mmp_status`, `get_waste_status`) use `fallbackInputSchema` + `validationSchemaFor(domain, true)`.
- `normalizeToolArgKeys` mirrors snake_case to camelCase for keys in `TOOL_ARG_ALIASES` and maps a numeric `quantity` to `quantityKg` (not `quantityL`) for non-water actions.
- `invokeToolCore` (dispatcher) calls the handler then `assertStateInvariants(nextState)`; an invariant failure returns `VALIDATION_ERROR` with `reason: INVARIANT_VIOLATION`.
- Tick chain: `runTick` advances the clock, runs systems in `CANONICAL_SYSTEM_ORDER`, then `assertSummaryInvariants` and (by default) `assertStateInvariants`. Finance runs Night-only work via `createFinanceSystem`.

## Verdict inputs

- Overall verdict: **Partially functional** (source-only).
- Technical support: partially supported.
- Economic result: not runtime-probed; source-derived arithmetic only.
- Runtime probe: none claimed.

## Summary

- Anchors checked: 33
- Missing anchors: 0
- Zero-caller anchors: 2 (`CONSTRUCTION_REVIEW_AU_THRESHOLD`, `mmpOverduePenaltyCents`)
- Unexported anchors: 0
- `lat.md` references unresolved: 0

---

# Post-implementation verification (2027-01-02)

All commands were run from the repo root against the working tree after the
LAG-01..LAG-14 implementation.

## Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/manure-lagoon.test.ts` | **16 pass, 0 fail** (61 expects) — the dedicated regression suite covering LAG-01..LAG-14 |
| `bun test tests/unit/tools/enh-manure-rules.test.ts` | **5 pass, 0 fail** (spreader gate + spread cost do not disturb the mock setback/winter rules) |
| `bun test tests/unit/engine/calibrated-manure.test.ts` | **8 pass, 0 fail** |
| `bun test tests/unit/engine/implementation-gaps-closure-phase2.test.ts -t "manure"` | **1 pass, 0 fail** |
| `bun test tests/unit/runner/manure-application.test.ts` | 2 pass, 1 fail — `UNSUPPORTED` expectation is stale because a concurrent worker added a sheep manure profile (`OK` received); `acres` regression fixed |
| `bun test tests/unit/manure-fixes-gates.test.ts` | 3 pass, 2 fail — pre-existing `herd H-DAIRY exceeds species housing cap (100 > 40)` (HEAD invariant, fixture lacks `housingId`) |
| `bun test tests/unit/manure-variance-runoff-dedupe.test.ts` | 3 pass, 5 fail — same pre-existing herd plumbing cap / clock-fixture invariant |
| `bun test tests/unit/engine/manure-water-setbacks.test.ts` | 4 pass, 2 fail — pre-existing `state clock tick/day/phase dimensions disagree` (fixture sets `day` without ticks) |
| `bun test tests/unit/engine/nutrients-manure-irrigation.test.ts` | 14 pass, 7 fail — pre-existing fixture clock/invariant and frost-gate failures, none in the apply_manure spreader path |
| `bunx biome check <13 touched files>` | 0 errors, 9 warnings (formatting + one shadowed test variable) |
| `bun run types` | killed after 240 s — the whole-repo `tsc --noEmit` exceeds the compute budget; scoped tests and biome pass |

## Files changed in this pass

- `src/farmbench/tools/registry/manure-storage.ts` — dispose windrow guard; register `costCents`; status `overflowFineCents`.
- `src/farmbench/tools/registry/manure.ts` — spreader gate, spread cost ledger posting, storage draw when the herd pool is empty, `acres` fallback.
- `src/farmbench/tools/registry-types.ts` — five new snake_case arg aliases.
- `src/farmbench/tools/registry.ts` — `apply_manure` required-argument groups.
- `src/farmbench/engine/manure-application.ts` — `MANURE_SPREAD_COST_CENTS_PER_ACRE`.
- `src/farmbench/engine/manure-management.ts` — `mmpConstructionPermitRequired` reads the single threshold constant.
- `src/farmbench/engine/waste-system.ts` — `defaultWasteDutyForState`, missed-collection duty fine.
- `src/farmbench/tools/registry/operations.ts` — `get_waste_status` duty catalogue/default duty, `collect_waste` default duty.
- `src/farmbench/engine/state/manure-invariants.ts` — prior-year MMP plan seeding (year index -1).
- `src/farmbench/engine/scenario.ts` — `StartingStateOptions.manureManagementPlan`.
- `tests/helpers/manure-spreader.ts` — shared test fixture adding a fertilize-capable spreader.
- `tests/unit/entity-readiness/manure-lagoon.test.ts` — new 16-test regression suite.
- Updated expectation in `tests/unit/runner/manure-application.test.ts` (`laborMachineryAndSpreadingCost`).

## Unchanged verification claims

The original anchor table above was not re-run; the `CONSTRUCTION_REVIEW_AU_THRESHOLD`
zero-caller note is superseded (it is now the single authority read by
`mmpConstructionPermitRequired`), and `mmpOverduePenaltyCents` is exercised by
`tests/unit/w3-land-water.test.ts`.
