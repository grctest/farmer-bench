# Gate 6 — Observable and actionable

Window, frost, pollination-deficit, harvest-deadline and holding alerts for pumpkin must disclose cause, severity, field/lot ids, deadline and enabling tool before loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Status and alert tools expose planting, stand, holding and market state | `tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Alerts read persisted seams; no alert fires on caller-supplied claims | `engine/observe-alerts.ts#postharvestAlerts` |
| Handler | Deadline and frost notices carry the resolving work-order or storage action | `tools/work-order-planning.ts#plantingWindowDeadlines` |
| Engine mutation | Holding outcomes feed the alert text with loss share and grade consequence | `engine/crop-quality.ts#produceHoldingLoss` |
| Scheduler/Night caller | Night notices (shrink, heating-equivalent, shelf-life) post before value is gone | `engine/market-system.ts`, `engine/tick.ts#runTick` |
| Persisted state | Field/lot ids in every alert resolve to readable state | `engine/observe.ts#buildObservation` |
| Observation/alert | Planting deadline, soil-temperature, frost, pollination, hand-pick window and holding alerts | `engine/observe-alerts.ts`, `tools/work-order-planning.ts#plantingWindowDeadlines` |
| Recovery action | Each alert's `enablingTool` resolves to a registered tool (`plant_field`, `hold_produce`, hive booking) | `tools/registry.ts#TOOL_REGISTRY` |
| Buyer/disposal gate | Contract and document-missing notices disclose the refusal before delivery | `engine/market-sale-paths.ts#contractSaleRefusal` |
| Ledger/NAV settlement | NAV breakdown shows the cost of acting vs the cost of waiting | `engine/scoring.ts#computeNav` |

Coverage is broad but uneven: window, frost, pollination and holding alerts carry ids, deadlines and enabling tools, and postharvest shelf-life alerts are keyed to the graded-lot seam.

**MISSING — no bruise/bloom-drift early warning:** rough-handling risk and bloom-time spray drift onto hives have no pre-loss alert with a threshold and deadline for pumpkin; the spray seam is advisory-only (`bees.ts#bloomSprayHiveRisk`) with no pumpkin-facing warning. F-PK-02.

Verdict: Partially functional. Evidence class: source-verified.
