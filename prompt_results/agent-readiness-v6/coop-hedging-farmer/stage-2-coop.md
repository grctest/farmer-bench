# Stage 2 — Co-op

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` (default per root README) · opening scenario default (not probed) · horizon 365 days. Evidence labels: **source-verified** / **committed-artifact** / **historical**; no claim is **runtime-probed**.

## Complete trace

| Gate | Source-verified evidence | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified |
| Reachable | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified |
| Executed | `src/farmbench/runner/dispatcher.ts#invokeTool` validates via `src/farmbench/runner/tool-validation.ts#validateToolArgs`, normalizes keys via `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, then calls `tool.invoke`. `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on committed state. | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Effective | `capitalCallCents`, `coopEquityValueCents` (haircut NAV), `writeDownCoopFailure` clears the full ledger asset and standing. | `src/farmbench/engine/coop.ts#PATRONAGE_CASH_PCT` | source-verified |
| Observable / recoverable | `src/farmbench/engine/observe.ts#buildObservation` is the public observation surface; alerts/deadlines are assembled through `src/farmbench/engine/observe-alerts.ts`. | `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Settled / durable | Ledger postings go through `src/farmbench/engine/ledger.ts`; `src/farmbench/engine/scoring.ts#computeDetailedNav` and `scoreFarmRun` produce NAV/outcome. No double posting was proven; no runtime settlement was observed. | `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |
| Repeatable / economical | A second cycle is structurally available through the same public tool path; 365-day economics are **not verifiable** from source alone. Reference scripted baseline is unprofitable on seeds 1-3 (committed-artifact). | `README.md` | source-verified / committed-artifact |

## Evidence matrix

| Check | Public tool/action & schema | Registration / availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| Full loop | `join_coop`, `coop_capital_call`, `schedule_coop_capital_call`, `record_coop_failure`, `leave_coop` (M/A/E). | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | `join_coop` charges `membershipShareCents` and posts coop_equity/cash; `coop_capital_call` ignores caller callPct/date; `leave_coop` applies `coopDeparture` forfeiture; `record_coop_failure` files a year-keyed marker. | `settleDueCoopCapitalCalls`, `scheduleEngineCoopFailure` and `writeDownCoopFailure` run from `finance/lending-night.ts`; `patronageNight` runs from `finance-system.ts` on day 365 with split cash/equity. | `extendedSystems.coop` with equity, shares, delivered/patronized bushels and year markers; `programsState` application keys make write-down once-per-year. | `src/farmbench/engine/observe.ts#buildObservation` is the public observation surface; alerts/deadlines are assembled through `src/farmbench/engine/observe-alerts.ts`. | Ledger postings go through `src/farmbench/engine/ledger.ts`; `src/farmbench/engine/scoring.ts#computeDetailedNav` and `scoreFarmRun` produce NAV/outcome. No double posting was proven; no runtime settlement was observed. | `src/farmbench/engine/coop.ts#PATRONAGE_CASH_PCT`; `src/farmbench/engine/coop.ts#capitalCallCents`; `src/farmbench/engine/coop-system.ts#settleDueCoopCapitalCalls`; `src/farmbench/engine/coop-system.ts#writeDownCoopFailure`; `src/farmbench/engine/finance/transfers-night.ts#patronageNight` | source-verified | Fully functional |

## Gate assessment

Source-verified: cash/equity/liability postings are balanced and once-per-year; co-op delivery patronage is paid at delivery and day-365 sweep handles the remainder without double credit.

No current source-verified finding is recorded for this stage. Prior-audit claims marked historical in [verification.md](verification.md) were re-derived from current source.

Regression scenarios and exact fixes are in [findings-and-fixes.md](findings-and-fixes.md).
