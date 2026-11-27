# Stage 8 — Repeatability (mixed flower + oilseed sunflower)

**Stage verdict:** Not verifiable. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**; **committed-artifact** note.

**Scope:** repeat a flower cutting cycle and an oilseed harvest cycle in the same year, cross a year boundary, and verify invariants and terminal settlement without assuming profitability.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry.ts#TOOL_REGISTRY:578` | source-verified | — |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802` | source-verified | — |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | — |
| Handler | Stages 1–7 | source-verified | — |
| Engine mutation | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion:2394` | source-verified | One harvest settlement; no cut cycle. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler:599`; `src/farmbench/engine/labor-system.ts#runNightDomainPasses:678` | source-verified | Night/year passes run. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102`; `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots:1910` | source-verified | Invariants on every tick/read. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | — |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun:968`, `#computeDetailedNav:1484` | source-verified | Terminal settlement generic. |
| Reference | `README.md:3`; `docs/reference/scripted-year-baseline.json` | committed-artifact | Whole-farm driver, not mixed flower/sunflower. |

## Positive path

Repeatability machinery is real for supported crops: `runScheduler:599` and `runNightDomainPasses:678` carry multiple work orders across a year, `assertStateInvariants:102` and `assertHistoryAndGradedLots:1910` hold on every tick and persisted read, and `scoreFarmRun:968` settles terminally. An oilseed sunflower harvest can be repeated in a season.

## Negative / guard path

There is no flower cutting cycle to repeat (Stage 5), so the paired-repeat and year-boundary test for the flower enterprise is impossible in current source. No mixed-enterprise NAV split exists (`computeDetailedNav:1484`), no fixed-seed mixed run was executed, and the committed baseline is not a two-enterprise comparator. No profitability claim is made.

## Findings

- **MS-01…MS-04:** core separation blockers, see [findings-and-fixes.md](findings-and-fixes.md).
