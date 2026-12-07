# Gate 1 — Triggerable and reachable

**Verdict: pass.**

Each damage state and recovery action is reachable from a public tool or the Night pass.

| Field | Trace |
|---|---|
| Public tool/action and schema | `repair_machine`, `manage_shop`, `manage_sprayer clean`, treatment tools, drying, replant, cull, `repair_structure` |
| Registration/availability predicate | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#availableToolsForState` |
| Handler | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | `sprayer-hygiene.ts#cleanSprayer`; `livestock-health.ts#recordTreatment`; `drying.ts#estimateDrying`; `crop-operations.ts#applyFieldOperationCompletion`; `livestock-value.ts#removeHeadAndValue`; `perennial-blocks.ts#removeBlock`; `waste-system.ts#chargeWasteDuty` |
| Scheduler/Night caller | Night lay-up drain, tile/burst repair stamp, custom-work settlement |
| Persisted state | treatment courses, holds, residue maps, grade, stand, head/value, block history, waste records |
| Observation/alert | `observe-alerts.ts#noticeEnablingTool`, `#namedDeadlines` |
| Recovery action | all of the above |
| Buyer/disposal gate | `lender.ts#lienSaleGuard`; `market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | `ledger.ts#postLedgerEntry`; `scoring.ts#computeNav`, `#environmentalQualityBreakdown` |
| Exact source symbol | `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer`; `src/farmbench/engine/livestock-health.ts#recordTreatment` |
| Evidence class | source-verified |

Notes: the recovery tools are declared in the registry (`machinery-repair.ts`,
`shop.ts`, `livestock` registry, `perennial-blocks`, `waste-system`), not
fixture-only helpers.
