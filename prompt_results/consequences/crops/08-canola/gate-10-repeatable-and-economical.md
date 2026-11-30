# Gate 10 — Repeatable and economical

A second canola season (two-year rotation) must terminate without harness faults; guard paths must fail safely and support cost must stay separate from viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Full plant→harvest→store→sell cycle re-runnable in year two under the same schemas | `tools/registry.ts#TOOL_REGISTRY`, `tools/registry.ts#exportToolSchemas` |
| Registration/availability predicate | Rotation interval 2 enforced through `rotationPathogenPressure` and interval inoculum, not a hard plant block | `engine/crop-quality.ts#rotationPathogenPressure`, `engine/crop-quality.ts#ROTATION_INTERVAL_YEARS` |
| Handler | Year-two completion re-derives stand, credit exclusion and settlement from fresh state | `engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Tight canola rotation compounds `refinedRotationQualityFactor` downward across seasons | `engine/crop-quality.ts#refinedRotationQualityFactor` |
| Scheduler/Night caller | `runTick` and carry-over resume the second season from persisted history | `engine/tick.ts#runTick`, `engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | Four-season `fieldHistory`, seedbank, debts and carry lots persist into the next crop year | `engine/state/field-state.ts` |
| Observation/alert | Guard rejections (bad args, unknown labels) return tool codes, never harness faults | `runner/tool-validation.ts#validateToolArgs` |
| Recovery action | Second-season replant/spray/dry charged again at real cost; no cross-year free reset | `engine/timing-curves.ts#replantEconomics` |
| Buyer/disposal gate | Year-two lots re-face the same 0.8x fallback and `canola_oil` identity gates | `engine/timing-curves.ts#contractSettlementMode` |
| Ledger/NAV settlement | Two-year NAV reconciles opening vs terminal bases with no double-count across rollover | `engine/scoring.ts#scoreFarmRun`, `engine/scoring.ts#computeNav` |

Repeatability is structurally live, but economic viability is **not verifiable** source-only: committed reference economics are unprofitable and no per-enterprise canola margin was re-measured without a runtime probe. The pod-shatter gap (F-CA-01) also means a repeated late-harvest season understates its loss.

Verdict: Partially functional. Evidence class: source-verified.
