# Stage 3: Best and worst time to hire: seasonal capacity windows — Custom drilling

Verdict: Partially functional (source-only). Re-audited against current source on 2026-11-28.

`contractorPoolCrewDays` applies the seeded `0.85-1.15` weekly band (`contractor-capacity.ts:121-142`); `contractorBookedShare` is a Gaussian about `PEAK_WEEK` with `SEASON_SPREAD_WEEKS = 3` (`:150-175`). Booked share is visible via `contractorMarketView` (`machinery.ts:543-593`).

## Evidence matrix

| Claim | Source symbol / line | Evidence class |
|---|---|---|
| Service id/label/rate/peak/pool constants | `src/farmbench/engine/contractor-capacity.ts#BASE_RATE_CENTS,#PEAK_WEEK,#SEASON_SPREAD_WEEKS,#BASE_POOL_CREW_DAYS (60-99)` | source-verified |
| Seeded pool and Gaussian booked share | `src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays,#contractorBookedShare (121-175)` | source-verified |
| Rate curve and 2.5x ceiling | `src/farmbench/engine/commercial-helpers.ts#contractorRate,#CONTRACTOR_RATE_CEILING_MULTIPLE` | source-verified |
| Quote floor, 9-week scan, 0% refusal | `src/farmbench/engine/contractor-capacity.ts#contractorQuotedRateCents,#bookContractor,#nextWeekWithCapacityFor (238-415)` | source-verified |
| 25% penalty and 0.8-1.2 reputation factor | `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT,#cancellationPenaltyCents,#reputationAdjustedContractorCapacityPct (102,440-494)` | source-verified |
| Single provider-visible hire/market tool entries | `src/farmbench/tools/registry/machinery.ts#hireContractorToolEntry,#getContractorMarketToolEntry (2015-2024,3156-3164); registry.ts#exportToolSchemas (802-822)` | source-verified |
| Night effect, cash gate and ledger post | `src/farmbench/engine/coop-system.ts#contractorBookingFieldEffect,#settleDueContractorBookings (731-801,895-1195)` | source-verified |
| Tick/observation/invariants | `src/farmbench/engine/tick.ts#runTick; observe-views.ts#contractorView (3371-3399); state/invariants.ts#assertStateInvariants` | source-verified |
| Stage-specific: Best and worst time to hire: seasonal capacity windows | `contractorPoolCrewDays` applies the seeded `0.85-1.15` weekly band | source-verified |

## Complete trace

| Layer | Current-source trace |
|---|---|
| Public tool / action and schema | `hire_contractor` (domain `machinery`, action `hire_contractor`, phase `M/A/E`) at `machinery.ts:2015-2024`; read surfaces `get_machinery_status` (`:727-732`), `get_contractor_market` (`:1992-1999`) and `get_shared_market` (`foundation.ts:679-771`). Closed generated schema via `registry.ts#TOOL_REGISTRY` and `REQUIRED_TOOL_ARGS`. |
| Registration / availability | Single entries via `machineryToolEntries`; named exports `hireContractorToolEntry`/`getContractorMarketToolEntry` at `:3156-3164`; `providerVisibleTools`/`exportToolSchemas` at `registry.ts:736-738,802-822`. **H-01:** no `available: externalLaborAllowed` predicate. |
| Handler / engine mutation | `hireContractorToolEntry.invoke` (`machinery.ts:2024-2517` scheduled window, `:2518-3050` immediate) validates service/field/acres/cash/rate, calls `bookContractor` and either applies a real effect or persists a `contractor_booking` item. |
| Scheduler / Night caller | `coop-system.ts#settleDueContractorBookings` (`:895-1195`) rechecks gates, applies `contractorBookingFieldEffect` and posts settlement; `tick.ts#runTick` runs the canonical system order. |
| Persisted state / invariants | `state.scheduled` booking item; `state.fields` residue/soil via `applyFieldOperationCompletion`; `state.ledger`/`finance.cashCents`; `state.reputation` via `COUNTERPARTY.contractor`; `assertStateInvariants` after tick. |
| Observation / alert | `observe-views.ts#contractorView` (`:3371-3399`); `machinery.ts#withContractorRefusalNotice` (`:448-471`); `observe-alerts.ts` maps contractor codes to next tools. |
| Ledger / NAV settlement | `ledger.ts#postLedgerEntry` posts balanced `contractor_expense` (or `structures`) debit + `cash` credit once; `scoring.ts#scoreFarmRun` derives NAV from ledger cash. |

## Findings touching this stage

- **C-01** — `get_machinery_status` publishes only one week of the nine-week quote table (Medium). Detailed evidence, exact fix and regressions in [findings-and-fixes.md](findings-and-fixes.md).
- **C-02** — prompt-named `nextWeekWithCapacity` is not the live booking scan (Low). Detailed evidence, exact fix and regressions in [findings-and-fixes.md](findings-and-fixes.md).
- **C-03** — next-available-week hint reuses one week's capacity context for every candidate week (Medium). Detailed evidence, exact fix and regressions in [findings-and-fixes.md](findings-and-fixes.md).
- **C-04** — label and peak-week drift across engine, tool registry and design doc (Low). Detailed evidence, exact fix and regressions in [findings-and-fixes.md](findings-and-fixes.md).

## Regression expectation (source-derived, not probed)

- Positive: a correctly-formed call with a real field, capacity, cash and an allowed enabling path routes to the handler and mutation in the trace above.
- Negative: named guard paths reject with specific codes (e.g. `CONTRACTOR_UNAVAILABLE`, `ENABLING_TOOL_REQUIRED`, `TILLAGE_SYSTEM_CONFLICT`, `FIELD_NOT_TRAFFICABLE`, `INSUFFICIENT_FUNDS`) before money or field state moves. Neither outcome was executed in this audit.
