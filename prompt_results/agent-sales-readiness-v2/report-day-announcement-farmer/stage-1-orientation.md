# Stage 1: Orientation

## Claim under audit

Does a tool expose the four report days and the phase clock before any sale?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| Tool registry plumbing | source-verified | `TOOL_REGISTRY` asserts name uniqueness at module load (`tools/registry.ts:578-644`); `providerVisibleTools()` filters placeholders (`:736-738`); `exportToolSchemas()` emits closed schemas (`:802-834`); `availableToolsForState()` filters phase/availability/domain (`:714-733`). |
| `manage_markets action=calendar` | source-verified | `tools/registry/market-rhythm.ts:46-54` returns `MARKET_REPORTS` and alert ids; `get_market_prices` returns market state. |
| Clock | source-verified | `state.clock` and `advancePhase` are in observation; `marketRhythmAlerts` is included in observation alerts (`observe-views.ts:2897`). |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Orientation | `manage_markets`, `get_market_prices` | phase `M/A/E` + `*` | read-only | none | read-only | calendar + alerts | none | `market-rhythm.ts#marketRhythmAlerts`, `observe-views.ts:2897` | source-verified |

## Verdict

**Partially functional.** Calendar is reachable through `manage_markets` and alerts appear in observation, but not in the primary price read (RPT-03). No runtime probe.

## Findings raised by this stage

### RPT-03 — Low — `get_market_prices` does not surface upcoming report days

`marketRhythmAlerts` warns up to seven days ahead (`market-rhythm.ts:169-192`) and `manage_markets action=calendar` lists `MARKET_REPORTS` (`tools/registry/market-rhythm.ts:46-54`), but `get_market_prices` returns only market state. An agent that does not call the rhythm tool sees no announcement calendar in its primary price orientation.

**Fix:** Add a `reportCalendar` slice to `buildObservation` sourced from `MARKET_REPORTS` and `marketRhythmAlerts`.

**Positive regression:** Observation on day 83 warns that planting intentions is due on day 90.

**Negative regression:** No calendar appears in observation; test must fail after fix.

## Regression scenarios

Positive: day-83 calendar shows the day-90 report. Negative: calendar absent from `get_market_prices` today.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
