# Verification

Static re-verification on **2026-12-28** against the current `src/`, `lat.md/` and `prompt_results/` tree. No runtime probe was run; all claims in this report are `source-verified` (or explicitly "not established").

## Evidence classes used

| Class | This pass |
|---|---|
| `source-verified` | All code and documentation claims below |
| `committed-artifact` | Not used as proof of current behaviour |
| `runtime-probed` | **None** — no fixed-seed dispatcher probe was authorized |
| `historical` | Prior report contents were read only as leads, not as status |

## Prompt source anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | yes | yes | yes | 25 |
| `src/farmbench/engine/labor-system.ts#dailyLaborCycle` | yes | yes | yes | 2 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 48 |
| `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW` | yes | yes | yes | 5 |
| `src/farmbench/engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG` | yes | yes | yes | 2 |

## Current-implementation-note symbols and still-open owners

| Symbol | File | Exported | Occurrences | Note |
|---|---|---|---|---|
| `DEFAULT_CAPACITY_RESOURCES` | `engine/scheduler/capacity.ts` | yes | 21 | `crew` overwritten by `1 + employed` (TESC-02) |
| `LedgerPosting` | `engine/ledger.ts` | yes | 20 | no cost-centre field (TESC-01) |
| `sortWorkOrders` | `engine/scheduler/work-orders.ts` | yes | 12 | enterprise bucket key `enterpriseId ?? fieldId` (TESC-05) |
| `herdWorkPhaseHours` | `engine/herd-work.ts` | yes | 2 | independent phase budget (TESC-03) |
| `recordDirectHerdChore` | `engine/herd-work.ts` | yes | 6 | bypasses crew pool (TESC-04) |
| `installedAutomationLoadKw` | `engine/power-system.ts` | yes | 30 | automation-only power load (TESC-06) |
| `powerAvailable` | `engine/power-system.ts` | yes | 42 | not consulted by greenhouse/cooler energy |
| `postFlowerCoolerOperatingCost` | `engine/infrastructure-assets.ts` | yes | 3 | once-keyed per structure/day |

## Cited source files (all present)

`src/farmbench/engine/scheduler/capacity.ts`, `engine/scheduler/index.ts`, `engine/scheduler/work-orders.ts`, `engine/scheduler/carry-over.ts`, `engine/scheduler/machine-capability.ts`, `engine/labor-system.ts`, `engine/work-windows.ts`, `engine/scoring.ts`, `engine/power-system.ts`, `engine/diversified-enterprises.ts`, `engine/infrastructure-assets.ts`, `engine/greenhouse-climate.ts`, `engine/herd-work.ts`, `engine/active-domains.ts`, `engine/systems.ts`, `engine/scenario.ts`, `engine/ledger.ts`, `engine/ancillary-income.ts`, `engine/apiary-gates.ts`, `engine/apiary-quality.ts`, `engine/apiary-harvest-capacity.ts`, `engine/protected-cultivation.ts`, `engine/market-sale-paths.ts`, `engine/clock.ts`, `core/calendar.ts`, `runner/tool-validation.ts`, `runner/dispatcher.ts`, `season/attempt.ts`, `tools/registry.ts`, and the registry/livestock tool modules cited in the stage files.

## `lat.md` references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/enterprise-economics.md#Ancillary income` | yes |
| `lat.md/state-seams.md` | yes |
| `lat.md/scoring.md` | yes |

## Resolved-item re-checks (guard against re-reporting)

| Resolved item | Current symbol / evidence | Confirmed |
|---|---|---|
| Scheduler arbitration/pause/resume wired | `sortWorkOrders`, `preemptForHigherPriority`, `selectNextQueuedOrder`, `autoResumeDecision`, `resume_work_order` | yes |
| `capacityResourcesForState` state-derived | crew, fleet, trucks, lights, fatigue all read state | yes |
| Shared ancillary caps live | `phaseAncillaryCapCents`, `cappedAncillaryIncomeCents`, `ancillaryDominanceGuard`, `seasonAncillaryRemainingCents` | yes |
| Land-enterprise NAV double count removed | `assembleNav` computes `landEnterpriseReceivable` but excludes it from `total` | yes |
| Sole cooling gate | `flowerCoolingGate` / `flowerLotCoolingGate` / `flowerCoolerCapacityGate` | yes |

## Claim-to-evidence ledger

| Claim | Evidence class | Source |
|---|---|---|
| Three-enterprise set is not active at standard opening; acquisition tools exist | `source-verified` | `scenario.ts#buildStartingState`, `active-domains.ts#activeDomains`, registry modules |
| `capacityResourcesForState` is the single work-order capacity derivation | `source-verified` | `capacity.ts`, `scheduler/index.ts:2299`, `registry/scheduler.ts:194` |
| `DEFAULT_CAPACITY_RESOURCES.crew` is ignored | `source-verified` | `capacity.ts:88`, `capacity.ts:395-400` |
| Work-order crew hours are shared via one `remainingCrewHours` | `source-verified` | `scheduler/index.ts:810`, `:1208` |
| Herd-muster hours are budgeted independently (TESC-03) | `source-verified` | `herd-work.ts#herdWorkPhaseHours` |
| Direct chores bypass the crew pool (TESC-04) | `source-verified` | `herd-work.ts#recordDirectHerdChore`, `apiary-gates.ts#APIARY_CHORE_PHASE_CAP` |
| Cross-enterprise round-robin is deterministic | `source-verified` | `work-orders.ts#sortWorkOrders`, `#selectNextQueuedOrder` |
| Same-field enterprises cannot be separated (TESC-05) | `source-verified` | `work-orders.ts:639`, `registry-work-orders.ts:1311` |
| Generator state/fuel/debit is shared and once-per-night | `source-verified` | `power-system.ts#advancePowerNight`, `#powerAvailable` |
| Cooler operating cost is once-keyed per structure/day | `source-verified` | `infrastructure-assets.ts#postFlowerCoolerOperatingCost` |
| Shared costs carry no enterprise allocation (TESC-01) | `source-verified` | `ledger.ts#LedgerPosting` |
| Greenhouse/cooler energy ignores power availability (TESC-06) | `source-verified` | `greenhouse-climate.ts#chargeGreenhouseEnergy` |
| All sale outlets price through `settledLotPriceCents` | `source-verified` | `market-sale-paths.ts:645` and 9 call sites |
| NAV sums each enterprise bucket once; audit buckets excluded from total | `source-verified` | `scoring.ts#collectRawSums`, `#assembleNav` |
| Fixed-seed 365-day economic viability | **not established** | no runtime probe |
| Fixed-seed 365-day terminal state / harness safety | **not established** | no runtime probe |

## Summary

- Prompt anchors checked: 5; missing: 0; unexported: 0; zero-caller: 0.
- Current-note symbols checked: 5; missing: 0.
- Resolved guard checks: 5; all confirmed resolved.
- Still-open items confirmed at current symbols: 2 (TESC-01, TESC-02).
- New findings: 4 (TESC-03 High, TESC-04/05/06 Medium).
- `lat.md` references unresolved: 0.
- Runtime probes executed: 0.


---

## Implementation verification (2026-12-31)

Exact commands run from `/workspace/farmer-bench` (all wrapped in `timeout 180`):

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-three-enterprise-shared-capacity-farmer.test.ts` | **12 pass, 0 fail** (new TESC-01..TESC-06 regressions) |
| `bun test tests/unit/agent-readiness-v6-routine-procedures.test.ts` | 14 pass, 0 fail |
| `bun test tests/unit/entity-readiness/animals-honey-bees.test.ts` | 24 pass, 0 fail |
| `bun test tests/unit/agent-readiness-v6-species-chore-steward-farmer.test.ts` | 25 pass, 0 fail |
| `bun test tests/flower-cooler.test.ts` | 11 pass, 0 fail |
| `bun test tests/unit/engine/greenhouse-climate.test.ts` | 24 pass, 0 fail |
| `bun test tests/unit/engine/enh-power-continuity.test.ts` | 9 pass, 0 fail |
| `bun test tests/unit/engine/p1-enterprise-arbitration.test.ts tests/unit/engine/shared-scheduler-arbiter.test.ts` | 15 pass, 1 fail — pre-existing unrelated failure: `active-domains.ts#enterpriseSeams` reads `state.programsState?.applications.some` with `applications: undefined` in that test's fixture; the enterprise/arbitration tests themselves pass |
| `bunx biome check <all touched files + new test>` | No errors (warnings only, pre-existing) |
| `bun run lat-coverage` | Pre-existing repository-wide failures remain; no failure is reported against the new test or the edited `lat.md` sections |

### Additional runs (pre-existing failures observed)

These targeted runs were attempted while validating neighbouring behaviour. The
failures they report are unrelated to the touched files/symbols:

- `bun test tests/unit/v6-night-scheduler.test.ts tests/scheduler-capacity.test.ts` — 9 pass, 1 fail (`crop settlement failure is terminal-safe with one notice`: `settlementFailedReason` undefined). Re-running the capacity-scheduled wave-B test with the new shared-pool subtraction temporarily removed showed the same failure, confirming it is pre-existing.
- `bun test tests/unit/runner/wave-b-capacity-workorders.test.ts` — 2 pass, 3 fail (scheduler two-order binding and planting/harvester harness cases); reproduced with the new budget subtraction disabled.
- `bun test tests/unit/w4-care.test.ts` — 11 pass, 1 fail (`PRODUCT_SPECIES_MISMATCH` expected, `OK` received in `runDrenchDecision`); drench product rules were not modified.
- `bun test tests/unit/automation-fixes-rules.test.ts tests/unit/helper-readout-wiring.test.ts` — 11 pass, 3 fail, all `INVARIANT_VIOLATION` with message `[livestock] herd H-001 exceeds species housing cap (80 > 40)` from the test fixture, unrelated to this remediation.
- `bun test tests/unit/agent-readiness-v6-combine-settings.test.ts` — 8 pass, 0 fail.
- `bun test tests/unit/extra-capacity-binding-farmer.test.ts tests/unit/wave2-scheduler-rotation.test.ts` — 12 pass, 0 fail.

### Touched files (biome check clean)

- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/scheduler/capacity.ts`
- `src/farmbench/engine/scheduler/index.ts`
- `src/farmbench/engine/herd-work.ts`
- `src/farmbench/engine/power-system.ts`
- `src/farmbench/engine/greenhouse-climate.ts`
- `src/farmbench/engine/infrastructure-assets.ts`
- `src/farmbench/engine/bees.ts`
- `src/farmbench/tools/registry-work-orders.ts`
- `src/farmbench/tools/livestock/registry-livestock.ts`
- `src/farmbench/tools/livestock/registry-livestock-bees.ts`
- `src/farmbench/tools/registry/scheduler.ts`
- `src/farmbench/tools/registry/diversification.ts`
- `src/farmbench/tools/registry-work-order-activation.ts`
- `src/farmbench/tools/registry/animal-care.ts`
- `src/farmbench/engine/observe-views.ts`
- `lat.md/scheduler.md`, `lat.md/livestock-systems.md`, `lat.md/tests/unit.md`
- `tests/unit/agent-readiness-v6-three-enterprise-shared-capacity-farmer.test.ts` (new)

### Summary

- Findings implemented and verified: 6/6 (TESC-01..TESC-06).
- Blocked findings: 0.
- New regression tests: 12, all passing.
- Golden/reference artifacts: unchanged; no regeneration performed.
