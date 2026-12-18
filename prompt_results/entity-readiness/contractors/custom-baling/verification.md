# Verification log - custom baling (`baling`)

Prompt: `prompts/plan-prompt/contractors-05-custom-baling.md`. Source-first, read-only audit.

## Fixed parameters

| Parameter | Value |
|---|---|
| Seed | `farmbench-audit-baling-01` |
| Ruleset | `realism_v1` (sole ruleset; `resolveRunConfig` always resolves it) |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`; `buildStartingState`; `F-001` = 40 acres on the starting lease) |
| Horizon | 365 days / 1,460 ticks |
| Runtime probe | none authorized |

## What was run

**Nothing executable.** Per the hard constraints:

- No `bun test` and no part of the `check` chain.
- No live model provider.
- No dispatcher probe or play session.
- No file under `src/`, `tests/`, catalogs, configuration or `lat.md/` was modified.

The only computation performed was source-derived arithmetic: the baling pool/quote table was recomputed with a Python port of `src/farmbench/core/rng.ts#uniform` (length-framed BLAKE2b-64 coordinate, high 53 bits). The port was cross-checked against a **historical** runtime-probed value from a prior report (`seed 1`, `combine_harvest`, week 0, pool 25 in `prompt_results/testing-readiness/contractor-only-capacity-guard-farmer/quote-book-cancel.md`). That cross-check validates the arithmetic; it does not make the new figures runtime-probed, and they are labelled source-derived.

## Evidence classes

| Class | Use in this report |
|---|---|
| source-verified | Every claim about current behaviour, symbols, constants, guards and reachability, read from current source |
| committed-artifact | Checked-in tests and documents cited for intended behaviour (e.g. `tests/contractor-quote.test.ts`, `tests/unit/entity-readiness/contractors-custom-baling.test.ts`); they are dated evidence, not proof today's runtime behaves identically |
| runtime-probed | **None.** No runtime behaviour was observed in this audit |
| historical | Prior audit reports, used only as leads and for the RNG cross-check, never for current status |

## Sources read

Design documents (all non-test Markdown directly under `lat.md/`, plus root `README.md` and `CHANGELOG.md`), in particular: `machinery-labor.md`, `scheduler.md`, `simulation.md`, `crops.md`, `crop-operations.md`, `land-water.md`, `weather.md`, `livestock.md`, `livestock-systems.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `architecture.md`, `scoring.md`, `invariants.md`, `state-model.md`, `state-seams.md`, `design-decisions.md`, `glossary.md`, `error-model.md`, `engine-support.md`, `enterprise-economics.md`.

Current source (read directly, no semantic-search dependency):

| Area | Files / symbols |
|---|---|
| Capacity and pricing | `engine/contractor-capacity.ts` (all), `engine/commercial-helpers.ts#contractorRate`, `engine/tile-drainage.ts#tileInstallationCostCents` |
| Hire and market tools | `tools/registry/machinery/hire-contractor.ts` (all), `tools/registry/machinery.ts` (contractor market view, `get_machinery_status`, `get_contractor_market`, `cancel_contractor_booking`), `tools/registry/markets.ts#get_contractor_rate`, `tools/registry/foundation.ts#sharedMarketReport`, `tools/registry/advanced-systems.ts#PUBLISHED_CONTRACTOR_SERVICES` and `get_competitors` |
| Registry and schema | `tools/registry.ts` (`TOOL_REGISTRY`, `TOOL_BY_NAME`, `availableToolsForState`, `providerVisibleTools`, `exportToolSchemas`, `REQUIRED_TOOL_ARGS`), `tools/registry-types.ts#TOOL_ARG_ALIASES`, `tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `tools/input-schema-fallbacks.json` |
| Night settlement | `engine/coop-system.ts` (`settleBookingForfeiture`, `settleDueContractorBookings`, `contractorBookingWorkOrder`, `contractorTileInstallEffect`), `engine/labor-system.ts#runNightDomainPasses`, `engine/tick.ts#runTick` |
| Forage / curing / baling | `engine/forage.ts` (windrow curing, wet gate, combustion, `applyForageWorkOrderCompletion`), `engine/crop-operations.ts#applyFieldOperationCompletion` (forage branch, `bale_straw` branch), `tools/registry-work-order-forage.ts`, `tools/registry-work-orders.ts` (`createOperationWorkOrder`, bale gates, activation) |
| Observation | `engine/observe.ts#buildObservation`, `engine/observe-views.ts#buildObservationTail` contractor/forage blocks, `engine/observe-alerts.ts#contractorBookingAlerts`/`tillBookingAlerts`/`domainObservationAlerts` |
| Ledger / NAV / invariants | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts` (`computeNav`, `outstandingObligationsCents`, `scoreFarmRun`), `engine/state/invariants.ts`, `engine/state/invariants-extra.ts#assertScheduledItems`, `engine/state/invariants-notice-dedup.ts`, `engine/finance/obligations-night.ts` |
| Reputation | `engine/reputation.ts`, `engine/labour-management.ts#externalLaborAllowed`, `engine/workforce.ts#crewPoolStatus`/`recordedOnlyContractorBookingsForState`, `engine/competitor-arena.ts#competitorArenaSummary`, `runner/competitors.ts#shareArenaCapacity` |
| Land | `tools/registry/leases.ts` (`buy_land`, `sell_land`) |
| Tests (read, not run) | `tests/contractor-hire-recorded-only.test.ts`, `tests/contractor-quote.test.ts`, `tests/unit/entity-readiness/contractors-custom-baling.test.ts` |

Prior reports consulted **after** forming findings from source: the previous `custom-baling` report in this folder (historical; superseded by this audit) and `prompt_results/testing-readiness/contractor-only-capacity-guard-farmer/` (historical leads and the seed-1 combine pool value).

## Stage coverage

| Stage | Runtime re-probed? | Evidence used |
|---|---|---|
| 1 Identity/discovery | no | source-verified; committed tests |
| 2 Recorded-only | no | source-verified reachability |
| 3 Seasonal capacity | no | source-verified + source-derived arithmetic |
| 4 Booking/capacity | no | source-verified; committed tests |
| 5 Pricing/reputation | no | source-verified; committed tests |
| 6 Quality gates | no | source-verified |
| 7 Cancellation/failures | no | source-verified; committed tests |
| 8 Fields/herds/machines/staff | no | source-verified |
| 9 Settlement/ledger/NAV | no | source-verified; committed tests |
| 10 Standing/reputation | no | source-verified; committed tests |
| 11 Observation/next tool | no | source-verified |
| 12 Profit/invariants/repeatability | no | source-derived economics; runtime not verifiable |

## Open questions that only a runtime probe could settle

1. Whether a peak-week `CONTRACTOR_UNAVAILABLE` occurs on any given seed (structurally reachable; not on the fixed seed).
2. Whether a full 365-day run with baling hires reaches day 365 without harness faults.
3. Whether the current committed CB tests still pass after the latest source changes (they were not run).
4. The exact observation JSON a live session renders for `contractor.quotes.baling` (the type omits it; the producer includes it).

## Limitations

- All economic figures are arithmetic on published formulas, not measured runs.
- The `baling` entry is exercised only through direct source reasoning; no provider session was opened.
- Prior reports may preserve finding ids and suggest probes, but no current status in this report rests on them.
