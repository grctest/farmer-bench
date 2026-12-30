# Verification — method, anchors and limits

Re-derived: 2026-12-28. Evidence class: **source-verified** only (no `runtime-probed` or `committed-artifact` claim).

## Audit context

- Ruleset: `standard` (the run config default; no ruleset mutation).
- Opening scenario: `buildStartingState(catalog)` — the default fleet includes `planter_8row`, `row_crop_tractor_150` etc.; the persona "no owned planter" is a *counterfactual* scenario evaluated from source, not runtime-probed.
- Seed: not executed (no fixed-seed dispatcher probe). The tests use seed `contractors-custom-planting`; that is recorded only as a test fixture reference.
- Horizon: 365 days (static), not run.

## Documents read (current implementation only)

All non-test Markdown directly under `lat.md/` were read as required, plus root `README.md` and `CHANGELOG.md`. Those used to establish current status:

- `lat.md/lat.md`, `lat.md/machinery-labor.md`, `lat.md/scheduler.md`, `lat.md/simulation.md`,
- `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/weather.md`, `lat.md/land-water.md`,
- `lat.md/catalog-domains.md`, `lat.md/catalog.md`, `lat.md/events-markets.md`,
- `lat.md/finance.md`, `lat.md/finance-night.md`,
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`,
- `lat.md/error-model.md`, `lat.md/invariants.md`, `lat.md/scoring.md`, `lat.md/persistence.md`.

`lat.md/tests/**` and `lat.md/.cache/**` were not used to establish current status.

## Source anchor resolution

Checked for file presence, symbol presence and identifier occurrences across `src/farmbench` (`rg -c` over `.ts`).

| Anchor | Result |
|---|---|
| `src/farmbench/engine/contractor-capacity.ts#ContractorService` | present |
| `...#BASE_RATE_CENTS` | present (plant 3200) |
| `...#PEAK_WEEK` | present (plant 6) |
| `...#SEASON_SPREAD_WEEKS` | present (3) |
| `...#BASE_POOL_CREW_DAYS` | present (plant 30) |
| `...#contractorPoolCrewDays` | present |
| `...#contractorBookedShare` | present |
| `src/farmbench/engine/commercial-helpers.ts#contractorRate` | present |
| `...#CONTRACTOR_RATE_CEILING_MULTIPLE` | present (2.5) |
| `...#contractorQuotedRateCents` | present |
| `...#bookContractor` | present |
| `...#nextWeekWithCapacity` | present |
| `...#CONTRACTOR_CANCELLATION_PCT` | present (0.25) |
| `...#cancellationPenaltyCents` | present |
| `...#reputationAdjustedContractorCapacityPct` | present |
| `src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICES` | present (module-private, 2 references) |
| `...#hireContractorToolEntry` | present; re-exported by `registry.ts` |
| `...#getContractorMarketToolEntry` | present; re-exported by `registry.ts` |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | present |
| `src/farmbench/engine/tick.ts#runTick` | present |
| `src/farmbench/engine/observe.ts#buildObservation` | present |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | present |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | present |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | present |
| `src/farmbench/engine/contractor-capacity.ts#nextWeekWithCapacityFor` | present |
| `...#contractorAvailableCrewDays` | present |
| `...#contractorAdjustedRemainingPct` | present |
| `src/farmbench/engine/contractor-terms.ts#CONTRACTOR_CANCELLATION_PCT` | present |
| `...#contractorForfeitureCents` | present |
| `...#CONTRACTOR_BOOKING_SETTLE_STANDING` | present |
| `...#CONTRACTOR_BOOKING_CANCEL_STANDING` | present |
| `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` | present |
| `...#contractorContext` | present |
| `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` | present |
| `...#contractorBookingForPlanting` | present (2 references) |
| `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` | present |
| `...#settleBookingForfeiture` | present |
| `...#contractorBookingWorkOrder` | present |
| `...#contractorTileInstallEffect` | present |
| `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | present |
| `...#adjustReputation` | present |
| `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity` | present — **zero source callers** (F-07) |
| `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays` | present; called from `field-work.ts` |
| `src/farmbench/tools/registry/foundation.ts#PUBLISHED_CONTRACTOR_SERVICES` | present |
| `src/farmbench/tools/registry/foundation.ts#get_shared_market` | present |
| `src/farmbench/engine/labour-management.ts#externalLaborAllowed` | present |

Source-occurrence counts (from `rg -c ... src/farmbench -g '*.ts'|awk sum`):
`CONTRACTOR_SERVICES 2`, `hireContractorToolEntry 5`, `getContractorMarketToolEntry 2`, `exportToolSchemas 13`, `runTick 8`, `buildObservation 16`, `postLedgerEntry 516`, `scoreFarmRun 26`, `assertStateInvariants 28`, `contractorPoolCrewDays 5`, `contractorBookedShare 4`, `contractorRate 9`, `contractorQuotedRateCents 22`, `bookContractor 9`, `nextWeekWithCapacity 8`, `CONTRACTOR_CANCELLATION_PCT 13`, `cancellationPenaltyCents 6`, `reputationAdjustedContractorCapacityPct 2`, `contractorForfeitureCents 6`, `contractorBookingWorkOrder 6`, `settleDueContractorBookings 3`, `contractorBookingForPlanting 2`, `createPlantingWorkOrder 5`, `zoneStandPlanterParity 1`, `carryoverPlantBackDays 6`, `REPUTATION_TRUSTED_MIN_SCORE 2`, `externalLaborAllowed 15`.

## Tool-path trace performed

1. `TOOL_REGISTRY` ← `orderedTools` ← `machineryToolEntries` (`registry.ts:190`); entries at `machinery.ts:645`, `:2081`, `:2118`, `:2167-2172`, `hire-contractor.ts:234`.
2. `providerVisibleTools` / `exportToolSchemas` (`registry.ts:1006`, `:1208`); admission predicate `placeholder !== true && agentSafe !== false`.
3. `availableToolsForState` (`registry.ts:1091-1135`): phase filter + `available` + `prerequisite` + explicit `hire_contractor` external-labour block.
4. Dispatcher: `invokeToolCore` phase gate (`dispatcher.ts:1218`), external-labour gate (`:1234`), handler exception classification (`:1590-1615`), invariant gate (`:1645-1660`).
5. Handlers: `hire_contractor` (`hire-contractor.ts:240-1540`), `plant_field` (`field-work.ts:255` → `createPlantingWorkOrder`), `cancel_contractor_booking` (`machinery.ts:2118`), `get_contractor_market`, `get_machinery_status`, `get_shared_market`.
6. Engine: `contractor-capacity.ts` (pool, share, rate, quote, booking, availability, reputation), `coop-system.ts` (settlement, forfeiture, binding), `labor-system.ts:582` (Night caller), `scheduler/index.ts` (binding, seed drawdown), `input-market.ts` (seed gate), `crop-completion.ts` (stand).
7. Observation: `observe.ts` (`buildObservation`, `allowExternalLabor`, deadlines), `observe-views.ts` (contractor block), `observe-alerts.ts` (plant alerts, `NOTICE_TOOL_BY_CODE`).
8. Settlement/state: `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun` + `computeNav` + `outstandingObligationsCents`, `invariants-extra.ts#assertScheduledItems`, `tick.ts#runTick`.
9. Tests inspected as static evidence only: `tests/unit/entity-readiness/contractors-custom-planting.test.ts`, `tests/unit/engine/contractor-*.test.ts`, `tests/contractor-*.test.ts` (not executed).

## What this audit does NOT claim

- No `bun test`, no check chain, no provider run, no dispatcher probe.
- No claim that the `plant` cycle succeeds at runtime, that a specific seed is profitable, or that the terminal state is reachable without harness faults. The 365-day reconciliation remains `not verifiable` until a fixed-seed run is performed.
- No source, tests, catalogs, configuration or `lat.md/` were modified. `prior/` and `probes/` were untouched (absent in this folder).

## Blockers to upgrading the verdict

1. **F-01** must be fixed before the persona's end-to-end loop can exist at all.
2. **F-02** must be fixed or the default zoned opening will lose camelCase booking ids.
3. A fixed-seed dispatcher probe (with explicit operator authorisation) is required to move the technical verdict off the source-only basis.
