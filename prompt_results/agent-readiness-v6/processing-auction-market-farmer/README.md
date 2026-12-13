# Processing-and-auction-market farmer - agent-readiness v6 audit

Target: `prompt_results/agent-readiness-v6/processing-auction-market-farmer/`
Prompt: `prompts/scenario-prompts/73-processing-auction-market-farmer.md`
Mode: unattended source-only audit. No test suite, no live model provider, no dispatcher probe.
Ruleset/scenario/horizon: sole ruleset `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`), livestock detail defaults to `individual`, horizon 365 days / 1,460 ticks (`src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`). No run was executed; no seed, opening herd or NAV is claimed.

## Overall verdict

**Partially functional** (technical support). **Economic viability: not established** (source-only; no 365-day run).

Processor and auction paths are live, gated by the shared sale gate, and settle through engine-derived economics. Processor pickup capacity is not reserved for the pickup day, and `pickupDay` is unbounded in a way that can create an invalid scheduled item.

## Severity counts

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 1 |

## Documents

| Document | Stage | Findings |
| --- | --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation | - |
| [stage-2-processor-path.md](stage-2-processor-path.md) | Processor path | F1, F2 |
| [stage-3-auction-path.md](stage-3-auction-path.md) | Auction path | - |
| [stage-4-sale-gates.md](stage-4-sale-gates.md) | Sale gates | F3 |
| [stage-5-weight-advice.md](stage-5-weight-advice.md) | Weight advice | - |
| [stage-6-settlement.md](stage-6-settlement.md) | Settlement | F1 |
| [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | Profit and repeatability | F1, F2 |
| [findings-and-fixes.md](findings-and-fixes.md) | all findings with fixes and regression scenarios | all |
| [verification.md](verification.md) | method, evidence classes, limits | - |

## Prior-finding status

| Prior id | Claim | Status |
| --- | --- | --- |
| PA-01 | `send_to_processing` never reads `herdId` and picks the first matching herd | **Not reproducible**: `src/farmbench/tools/registry/markets.ts#marketsToolEntries` reads `herdId` first, rejects `UNKNOWN_HERD`, checks species mismatch and head shortage, and the description documents the routing. |
| PA-02/03 | Low (unspecified in the prompt) | Re-checked the processor capacity and settlement seams: both handlers call `processorCapacityForState`; `settleDueProcessing` has a live Night caller (`src/farmbench/engine/market-system.ts`, line 553). New capacity gap recorded as F1. |

## Evidence classes

**source-verified**, **committed-artifact**, **runtime-probed**, **historical**. Source-only audit: runtime behaviour **not re-probed**.
