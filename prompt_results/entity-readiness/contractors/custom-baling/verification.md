# Verification — custom baling

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/`
tree. **No runtime probe was run**; `bun test` and live providers were not
started. Every row below is `source-verified` unless labelled
`committed-artifact`.

## Prompt anchor matrix

| Anchor (`file#symbol`) | Present | Exported | Live caller / use |
|---|---|---|---|
| `src/farmbench/engine/contractor-capacity.ts#ContractorService` | yes | yes | type union includes `baling` |
| `src/farmbench/engine/contractor-capacity.ts#BASE_RATE_CENTS` | yes | yes | `baling: 1400` |
| `src/farmbench/engine/contractor-capacity.ts#PEAK_WEEK` | yes | yes | `baling: 24` |
| `src/farmbench/engine/contractor-capacity.ts#SEASON_SPREAD_WEEKS` | yes | yes | value `3` |
| `src/farmbench/engine/contractor-capacity.ts#BASE_POOL_CREW_DAYS` | yes | yes | `baling: 30` |
| `src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays` | yes | yes | seeded 0.85–1.15 draw |
| `src/farmbench/engine/contractor-capacity.ts#contractorBookedShare` | yes | yes | Gaussian around week 24 |
| `src/farmbench/engine/commercial-helpers.ts#contractorRate` | yes | yes | 1400×(1+1.5×share²), ceil 10¢, cap 2.5× |
| `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_RATE_CEILING_MULTIPLE` | yes | yes | `2.5` |
| `src/farmbench/engine/contractor-capacity.ts#contractorQuotedRateCents` | yes | yes | delegates to `contractorRate` |
| `src/farmbench/engine/contractor-capacity.ts#bookContractor` | yes | yes | hire handler + custom-job market |
| `src/farmbench/engine/contractor-capacity.ts#nextWeekWithCapacity` | yes | yes | 8-week scan (public API re-export; observation harvest hint) |
| `src/farmbench/engine/contractor-capacity.ts#nextWeekWithCapacityFor` | yes | yes | live booking scan (`bookContractor`, hire handler) |
| `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT` | yes | yes | `0.25`; re-exported |
| `src/farmbench/engine/contractor-capacity.ts#cancellationPenaltyCents` | yes | yes | 25% of locked cost |
| `src/farmbench/engine/contractor-capacity.ts#reputationAdjustedContractorCapacityPct` | yes | yes | 0.8+score/250, capacity only |
| `src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICES` | yes | **no** | private list used by market view; baling included |
| `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` | yes | yes | one registry entry, external-labour gated |
| `src/farmbench/tools/registry/machinery.ts#getContractorMarketToolEntry` | yes | yes | one registry entry, 8-week read |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | provider-visible schemas |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | canonical tick; no second contractor settlement |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | publishes `contractor`, `forage`, `allowExternalLabor` |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | contractor expense/cash posting |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | NAV/terminal basis |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | scheduled booking + program-fund validation |
| `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | band threshold; exported |
| `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` | yes | yes | live moisture-derived baling settlement authority |

Additional anchors traced:

- `src/farmbench/engine/contractor-capacity.ts#contractorWeekQuote`
- `src/farmbench/engine/contractor-capacity.ts#contractorAvailableCrewDays`
- `src/farmbench/engine/contractor-capacity.ts#contractorAdjustedRemainingPct`
- `src/farmbench/engine/contractor-capacity.ts#contractorAllocationFactor`
- `src/farmbench/engine/coop-system.ts#settleDueContractorBookings`
- `src/farmbench/engine/coop-system.ts#settleBookingForfeiture`
- `src/farmbench/engine/coop-system.ts#contractorBookingCancellationCents`
- `src/farmbench/engine/scheduler/index.ts#CAPACITY_SHORTFALL` (`CONTRACTOR_SERVICE_FOR_OPERATION`)
- `src/farmbench/engine/observe-views.ts#quoteWeeksFor`
- `src/farmbench/engine/observe-alerts.ts#contractorBookingAlerts`
- `src/farmbench/tools/registry/machinery.ts#contractorMarketView`
- `src/farmbench/tools/registry/foundation.ts#sharedMarketReport`
- `src/farmbench/tools/registry/machinery.ts#cancel_contractor_booking`
- `src/farmbench/engine/forage.ts#baleForage`
- `src/farmbench/engine/forage.ts#projectForageWindrows`
- `src/farmbench/engine/workforce.ts#crewPoolStatus`
- `src/farmbench/engine/workforce.ts#recordedOnlyContractorBookingsForState`

## Prompt anchor mismatches (reality vs prompt)

| Prompt claim | Current reality | Class |
|---|---|---|
| `src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICES` | symbol exists but is module-private (`const`, not exported) | source-verified |
| "9-week-ahead booking scan through `nextWeekWithCapacity`" | live surface is **8 weeks** (`current..+7`); booking uses `nextWeekWithCapacityFor` over the 8-week quotes; `nextWeekWithCapacity` is only used for harvest hint. Committed test `lat.md/tests/unit-root.md` pins 8 weeks. | source-verified + committed-artifact |
| `bookContractor` next-week hint "above physical pool cap at trusted standing" | `contractorAvailableCrewDays` caps at physical free crew-days; verified resolved in current source. | source-verified |
| "missing immediate crew-day drawdown persistence" | Resolved: `hire_contractor_crew:<year>:<week>:<service>` in `programsState.funds` is read by `bookedCrewDaysForWeek`. The residual gap is settled scheduled bookings (CB-AUD-04), not immediate hires. | source-verified |

## Source files reviewed

- `src/farmbench/engine/contractor-capacity.ts`
- `src/farmbench/engine/contractor-terms.ts`
- `src/farmbench/engine/commercial-helpers.ts`
- `src/farmbench/engine/coop-system.ts`
- `src/farmbench/engine/reputation.ts`
- `src/farmbench/engine/forage.ts`
- `src/farmbench/engine/labor-system.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/engine/state/types.ts`
- `src/farmbench/engine/scheduler/index.ts`
- `src/farmbench/engine/scheduler/work-orders.ts`
- `src/farmbench/engine/crop-operations.ts`
- `src/farmbench/engine/workforce.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry/machinery.ts`
- `src/farmbench/tools/registry/machinery/hire-contractor.ts`
- `src/farmbench/tools/registry/foundation.ts`
- `src/farmbench/tools/registry/advanced-systems.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/tools/input-schema-fallbacks.json`
- `src/farmbench/tools/registry-work-orders.ts`
- `src/farmbench/tools/registry-work-order-forage.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/tools/tool-codes.ts`

Committed artifacts against which expectations were checked (not executed):
`tests/unit/entity-readiness/contractors-custom-baling.test.ts`,
`tests/contractor-quote.test.ts`,
`lat.md/tests/unit-entity-readiness.md`,
`lat.md/tests/unit-root.md`.

## lat.md references resolved

`lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`,
`lat.md/machinery-labor.md`, `lat.md/scheduler.md`, `lat.md/simulation.md`,
`lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/land-water.md`,
`lat.md/weather.md`, `lat.md/livestock.md`, `lat.md/livestock-systems.md`,
`lat.md/events-markets.md`, `lat.md/finance.md`, `lat.md/finance-night.md`,
`lat.md/tool-domains.md`, `lat.md/error-model.md`,
`lat.md/scoring.md`, `lat.md/invariants.md`. All present.

## Runtime and tooling status

- No `bun test`, full check chain, live model provider, or dispatcher probe
  was run. Runtime behaviour is therefore **not verified**.
- Source-derived arithmetic (bounds) was used only for impossibility/range
  claims, never as a success claim.
- `prior/` and `probes/` were not present in this report folder and were not
  touched.

---

## Post-implementation verification (2026-12-31)

All CB-AUD findings were implemented and checked against the live tree. The
original source-only audit evidence above is retained unchanged.

### Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/contractors-custom-baling.test.ts` | 30 pass, 0 fail (30 tests: CB-01..08 plus CB-AUD-01..09 regressions) |
| `bun test tests/contractor-quote.test.ts` | 12 pass, 0 fail |
| `bun test tests/unit/entity-readiness/contractors-contractor-only-capacity.test.ts` | 11 pass, 0 fail |
| `bun test tests/unit/entity-readiness/contractors-capacity-guard.test.ts` | 8 pass, 0 fail |
| `bun test tests/unit/entity-readiness/contractors-custom-combine-harvest.test.ts` | 40 pass, 0 fail |
| `bun test tests/observation-alerts.test.ts` | 11 pass, 0 fail |
| `bunx biome check <touched source/test files>` | exit 0; 11 pre-existing warnings (shadowing), no errors |
| `lat check` | 274 pre-existing repo diagnostics; none introduced by the touched `machinery-labor#Contractor capacity` paragraph edits |

### Observed failures outside the CB-AUD scope

- `bun test tests/contractor-hire-recorded-only.test.ts`: the two
  `combine_harvest` catalog cases fail with `ENABLING_TOOL_REQUIRED` /
  `FROST_RISK`; the baling recorded-only case passes.
- `bun test tests/unit/entity-readiness/equipment-baler-hay-equipment.test.ts`:
  pre-existing `BALER-002` positive (stale expectation that a recorded-only
  baling hire mints a lot) and `BALER-019` fail; unrelated to CB-AUD changes.

### Affected golden/reference artifacts

No golden/reference regeneration was run (per constraints). The pricing basis
change (CB-AUD-01) can move contractor quote values where standing or an arena
exists and the quote-bearing observation hash; reference artifacts that embed
those fields may need a later operator regeneration.
- `timeout 60 bun run types` did not finish within 60s and was terminated
  (`SIGTERM`) — recorded as environment-limited, not a type failure.
