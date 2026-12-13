# Stage 7 - Frost, winterisation and burst pipe

**Stage question:** Are the winterisation deadline, frost gates, burst outcome, repair window and recovery live, dated and recoverable rather than advisory text?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Deadline day 280; status is year-scoped | `src/farmbench/engine/water-rights.ts#WINTERISATION_DEADLINE_DAY`, `#winterisationStatus` (997-1020) | source-verified | confirmed |
| Winterise completion stamps the current year and posts 6,000¢ | `#applyWinteriseCompletion`; `#WINTERISATION_COST_CENTS` (958) | source-verified | confirmed |
| Burst charges 65,000¢ and disables irrigation for 21 days | `#burstPipeOutcome` (1046-1070), `#BURST_PIPE_REPAIR_COST_CENTS` (963), `#BURST_REPAIR_WINDOW_DAYS` (966) | source-verified | confirmed |
| The burst stamp is persisted by Night and gates order and settlement | `#applyBurstToField` (1073-1085), `#burstActive` (1088-1096), `#applyBurstFromField` (1140-1165); `agronomy-field-weather.ts` (253-302) | source-verified | confirmed |
| `repair_burst_pipe` clears the stamp and posts once | `#clearBurstFromField` (1099-1112); tool `src/farmbench/tools/registry/water.ts` | source-verified | confirmed |
| Frost planting gate: severe ≤0 °C 0.65 failure risk else 0.3 | `#frostPlantingGate`; `#FROST_TENDER_CROPS` | source-verified | confirmed |
| Frost protection costs 18,000¢ and lifts survival 0.35/0.2 | `#frostProtectionOutcome`, `#FROST_PROTECTION_COST_CENTS` | source-verified | confirmed |
| Water-ops arms and resolves frost protection at Night | `src/farmbench/engine/water-operations.ts#armFrostProtection`, `#advanceWaterOpsNight` (456) | source-verified | confirmed |

## Trace

Day > 280 without a winterised stamp + cold snap → burst stamped with absolute until-day → irrigation blocked with `PIPE_BURST_ACTIVE` → `repair_burst_pipe` posts 65,000¢ once and clears → irrigation resumes. Frost: tender crop + forecast freeze → explicit override or refuse; armed protection resolves at Night.

## Gaps

- None source-verified.
