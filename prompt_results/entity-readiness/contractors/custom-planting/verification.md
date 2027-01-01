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

## Post-remediation verification (2026-12-31)

All source changes were re-verified by targeted checks (no full-suite sweep, no
golden/reference regeneration).

### Commands run and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/contractors-custom-planting.test.ts` | **20 pass / 0 fail** (13 pre-existing + CP-13..CP-19 new) |
| `bun test tests/contractor-quote.test.ts` | **18 pass / 0 fail** (horizon, market view, quote contract) |
| `bun test tests/unit/engine/contractor-forfeiture.test.ts` | **3 pass / 0 fail** |
| `bun test tests/unit/entity-readiness/contractors-custom-tillage.test.ts` | **29 pass / 0 fail** (shared machinery surface) |
| `bunx biome check <touched files>` | exit 0 (only pre-existing warnings on untouched lines) |
| `lat check` (after fixing the `machinery-labor.md` wiki link) | no new errors attributable to this report; the repo reports 286 pre-existing lat errors elsewhere |

### Probe scripts run (ad hoc, outside the report folder)

- `/tmp/probe-cp-f01.ts` — planter-less farm books `plant`, `plant_field` with the
  booking id returns `OK`, stand `corn_early`, order `machineId: CONTRACTOR`.
- `/tmp/probe-cp-f02.ts` — default zoned field accepts `bookingId`, `booking_id`
  and `contractorBookingId` and stamps the id into `effectData.bookingId`.
- `/tmp/probe-cp-f05.ts` — `get_contractor_market` with `cropId: 'corn'` publishes
  `minSoilTempC: 10`, `finalPlantingRunDay: 92`, and per-week
  `projectedSoilTempC`/`soilTempEligible`/`plantingWindowEligible`.
- `/tmp/probe-cp-f05b.ts` — at day 300 the plant scan returns
  `nextWeekWithCapacity: null` (window closed) while till returns `42`.
- `/tmp/probe-cp-f07b.ts` — `applyZoneDECommit` writes the zoned stand and its
  parity check passes.

### Regression-test additions

`tests/unit/entity-readiness/contractors-custom-planting.test.ts`:

- CP-13 (F-01): planter-less booking completes the crop, Night settles once +2.
- CP-14 (F-02): zoned camelCase `bookingId` reaches `effectData`.
- CP-15 (F-03): multi-week crew-days spread per week; next-year booking stays out
  of the current strip and quotes at its own year.
- CP-16 (F-04): observation `seedReadiness` for short/sufficient/absent specs.
- CP-17 (F-05): agronomic accept predicate, published gate fields, late-season
  scan returns null for plant while till stays bookable.
- CP-18 (F-06): nine-week horizon boundaries and hint metadata.
- CP-19 (F-07): zoned parity and persisted depth/population/down-force.

Two stale assertions were corrected for the current contract: CP-04 now expects
`BOOKING_ALREADY_ENABLED` when cancelling an already-fulfilled booking (the
unbound cancel still posts 25% and −3 standing), and CP-12 expects
`cancel_contractor_booking` not to be external-labour gated (cancellation remains
available when hiring is disabled).

### Still unverified

- No fixed-seed 365-day dispatcher run was performed; the economic result remains
  unprobed (not an open source defect).
- `tests/unit/entity-readiness/contractors-custom-drilling.test.ts` currently
  fails in this shared tree because its `hire_contractor` fixture requests a
  window whose later week is fully booked (`availableCrewDays: 0`); that is
  outside this report's scope and was not modified here.
