# Verification method - custom planting (`plant`)

## Basis

| Knob | Value |
|---|---|
| Seed | `farmbench` (engine fallback in the contractor/hire/observe paths; `OPENING_SEED` for the opening) |
| Ruleset | `realism_v1` (sole shipped ruleset) |
| Opening scenario | Canonical `standard` opening from `buildStartingState` (40-acre starting lease, opening fleet including `planter_8row`, two opening zones per field) |
| Horizon | 365 days, 1,460 ticks, 4 phases/day |

The persona variant used for reachability reasoning is the same opening after a live `sell_machine` of `planter_8row` (a reachable state transform, not executed in this audit).

## What was done

1. Read every non-test Markdown file directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`, focusing on `machinery-labor.md`, `scheduler.md`, `simulation.md`, `crops.md`, `crop-operations.md`, `weather.md`, `land-water.md`, `catalog-domains.md`, `catalog.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md` and `tools.md`.
2. Re-derived current reality from source: `contractor-capacity.ts`, `commercial-helpers.ts`, `tools/registry/machinery.ts`, `tools/registry/machinery/hire-contractor.ts`, `engine/coop-system.ts`, `engine/labor-system.ts`, the `plant_field` path (`tools/registry/field-work.ts`, `tools/registry-work-order-planting.ts`, `tools/registry-work-order-zones.ts`, `tools/registry-work-orders.ts`), `engine/observe.ts`, `engine/observe-views.ts`, `engine/observe-alerts.ts`, `engine/scoring.ts`, `engine/reputation.ts`, `engine/ledger.ts`, `engine/clock.ts`, `engine/tick.ts`, `engine/state/invariants*.ts`, `engine/state/record-state.ts`, `tools/registry/foundation.ts`, `tools/registry/advanced-systems.ts`, `engine/competitor-arena.ts` and `engine/timing-curves.ts`.
3. Resolved every `file.ts#Symbol` reference named in the prompt against the current tree (table below).
4. Wrote one document per section-3 stage with an evidence matrix and full trace, plus this file and `findings-and-fixes.md`.

The prior contents of this folder (a thin earlier report) were removed as stale. They were treated as **historical** only and were not used to establish any current status.

## What was NOT done

- No `bun test`, no aggregate check chain, no lint/typecheck.
- No live model provider call.
- No dispatcher probe, scripted run, fixed-seed 365-day run, dry run or engine-code execution. **Runtime behaviour is not re-probed.**
- No source, test, catalog, configuration or `lat.md/` file was modified.

## Evidence classes

| Class | Meaning | Used for |
|---|---|---|
| source-verified | Read from current source (and source arithmetic where stated) | every stage claim |
| committed-artifact | A checked-in artifact, dated evidence only | the generic reference-year context in stage 12 |
| runtime-probed | An executed probe of the live behaviour | **none - not authorized** |
| historical | Prior reports or artifacts, never proof of current status | the removed stale report |

A source-derived result can establish a defect or an impossibility (for example, that the plant order binds only owned machinery); it cannot prove that a dispatcher path succeeds at runtime. No runtime success is claimed anywhere in this report.

## Prompt-named symbol resolution

| Prompt symbol | Current source | Status |
|---|---|---|
| `contractor-capacity.ts#ContractorService` | `src/farmbench/engine/contractor-capacity.ts:14-24` | exported type |
| `#BASE_RATE_CENTS` | same file 80-90 | exported |
| `#PEAK_WEEK` | 94-104 | exported |
| `#SEASON_SPREAD_WEEKS` | 107 | exported |
| `#BASE_POOL_CREW_DAYS` | 110-120 | exported |
| `#contractorPoolCrewDays` | 142-163 | exported |
| `#contractorBookedShare` | 171-196 | exported |
| `commercial-helpers.ts#contractorRate` | `src/farmbench/engine/commercial-helpers.ts:16-29` | exported |
| `#CONTRACTOR_RATE_CEILING_MULTIPLE` | same file 13 (re-exported by contractor-capacity) | exported |
| `#contractorQuotedRateCents` | contractor-capacity 213-218 | exported |
| `#bookContractor` | 363-436 | exported |
| `#nextWeekWithCapacity` | 237-248 | exported |
| `#CONTRACTOR_CANCELLATION_PCT` | 122-123 | exported |
| `#cancellationPenaltyCents` | 480-491 | exported (units defective, CP-13) |
| `#reputationAdjustedContractorCapacityPct` | 535-547 | exported |
| `machinery.ts#CONTRACTOR_SERVICES` | `src/farmbench/tools/registry/machinery.ts:401-411` | module-private list (labels/rates live in contractor-capacity) |
| `#hireContractorToolEntry` | re-export at `machinery.ts:2049-2050`, defined `hire-contractor.ts:199` | exported |
| `#getContractorMarketToolEntry` | `machinery.ts:2044-2047` | exported |
| `registry.ts#exportToolSchemas` | `src/farmbench/tools/registry.ts` | exported |
| `tick.ts#runTick` | `src/farmbench/engine/tick.ts:83-120` | exported |
| `observe.ts#buildObservation` | `src/farmbench/engine/observe.ts` | exported |
| `ledger.ts#postLedgerEntry` | `src/farmbench/engine/ledger.ts:150` | exported |
| `scoring.ts#scoreFarmRun` | `src/farmbench/engine/scoring.ts:1291` | exported |
| `invariants.ts#assertStateInvariants` | `src/farmbench/engine/state/invariants.ts` | exported |
| `reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | `src/farmbench/engine/reputation.ts:90` | exported |
| `crop-zones.ts#zoneStandPlanterParity` | `src/farmbench/engine/crop-zones.ts:603` | exported, **no caller** (advisory/exported only) |
| `application-constraints.ts#carryoverPlantBackDays` | `src/farmbench/engine/application-constraints.ts:427`, consumed by `tools/registry/field-work.ts:321` | live |

## Reproducing a finding without running anything

Each finding in `findings-and-fixes.md` cites the exact file and symbol. To re-check one by reading:

- **CP-01/CP-02:** follow `plant_field` (`field-work.ts:303`) → `createPlantingWorkOrder` → `maybeActivateCropWorkOrder(..., {requireRunnable:true})` → `activateCropWorkOrderCore` → `bindRunnableCropWorkOrder`; note every machine read is `state.machinery.machines`, and compare with the Night plant branch in `coop-system.ts:1027-1033, 1373-1379`.
- **CP-03:** compare the `endDay` default at `hire-contractor.ts:420-437` with `deferrals >= 3` at `coop-system.ts:1100-1106`.
- **CP-04:** compare `bookingPrefix` at `hire-contractor.ts:615` with the id-only matches at `registry-work-order-planting.ts:287-299`, `coop-system.ts:957-973, 1154-1155, 796`.
- **CP-06:** evaluate `floor(adjusted/100*pool)` at `contractor-capacity.ts:274-277` against `contractorAvailableCrewDays` at 464-477 with score 100, pool 30, booked 25.
- **CP-11:** convert `PEAK_WEEK.plant = 6` to run days 43-49 and compare with `CALIBRATED_PLANTING_WINDOWS.corn.optimalStartDay = 110` (Jan DOY) at `timing-curves.ts:309-320`.

## Limitations

- No fixed-seed 365-day run was executed, so stage 12 is marked not verifiable at runtime. The economic result is a source-derived dominance argument, not a seed-profitability claim.
- Seeded RNG values (exact pool/rate per seed) were not computed; only formulas, bounds and window conversions are asserted.
- The committed generic reference artifact (`docs/reference/scripted-year-baseline.json`) does not exercise custom planting and is used only as context.
