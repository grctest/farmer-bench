# Stage 3 — Booking

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` (default per root README) · opening scenario default (not probed) · horizon 365 days. Evidence labels: **source-verified** / **committed-artifact** / **historical**; no claim is **runtime-probed**.

## Complete trace

| Gate | Source-verified evidence | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified |
| Reachable | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified |
| Executed | `src/farmbench/runner/dispatcher.ts#invokeTool` validates via `src/farmbench/runner/tool-validation.ts#validateToolArgs`, normalizes keys via `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, then calls `tool.invoke`. `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on committed state. | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Effective | `quoteCustomJob`, `acceptCustomJob`, `contractorWeekQuote`, `bookContractor`, `cancellationPenaltyFromCostCents`. | `src/farmbench/engine/custom-job-market.ts#acceptCustomJob` | source-verified |
| Observable / recoverable | `src/farmbench/engine/observe.ts#buildObservation` is the public observation surface; alerts/deadlines are assembled through `src/farmbench/engine/observe-alerts.ts`. | `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Settled / durable | Ledger postings go through `src/farmbench/engine/ledger.ts`; `src/farmbench/engine/scoring.ts#computeDetailedNav` and `scoreFarmRun` produce NAV/outcome. No double posting was proven; no runtime settlement was observed. | `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |
| Repeatable / economical | A second cycle is structurally available through the same public tool path; 365-day economics are **not verifiable** from source alone. Reference scripted baseline is unprofitable on seeds 1-3 (committed-artifact). | `README.md` | source-verified / committed-artifact |

## Evidence matrix

| Check | Public tool/action & schema | Registration / availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| Full loop | `quote_custom_job`, `accept_custom_job`, `post_custom_offer`, `record_ancillary_income`, `hire_contractor action=bookOnly\|startDay`, `cancel_contractor_booking`. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | `acceptCustomJob` checks offer idempotency, licence, neighbour, owner hours and caps; `hire_contractor` books capacity with cancellation terms. | `settleDueContractorBookings` runs in `labor-system.ts`; future bookings charge/execute/defer/expire at Night. | `acceptedOfferIds`, `settled` records, `contractor_booking` scheduled items. | `src/farmbench/engine/observe.ts#buildObservation` is the public observation surface; alerts/deadlines are assembled through `src/farmbench/engine/observe-alerts.ts`. | Ledger postings go through `src/farmbench/engine/ledger.ts`; `src/farmbench/engine/scoring.ts#computeDetailedNav` and `scoreFarmRun` produce NAV/outcome. No double posting was proven; no runtime settlement was observed. | `src/farmbench/engine/custom-job-market.ts#acceptCustomJob`; `src/farmbench/engine/contractor-capacity.ts#bookContractor`; `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` | source-verified | Partially functional |

## Gate assessment

Source-verified: booking and future-booking settlement are live. F26-01 corrupts the delivered service type after acceptance.

## Findings touching this stage

- **F26-01 (High):** `customJobFieldEffect` maps `custom_harvest -> combine_harvest` and `custom_spraying -> spraying`, passes the service into `contractorBookingWorkOrder` (which derives `harvest`/`spray`/`till` correctly), then overwrites the order with `operation: "till"` unconditionally. Every accepted field-service job therefore executes tillage on the neighbour field.

Regression scenarios and exact fixes are in [findings-and-fixes.md](findings-and-fixes.md).
