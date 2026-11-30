# Gate 01 — Triggerable and reachable (oats)

Gate statement: Every oats omission (frozen seedbed, early frost, boot drought, wet harvest, no harvest, damp bin) is reachable through a public plant/harvest/spray/store order or Night path, including the bu/ac seed path on plant and replant.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | plant/harvest work orders, spray/store/aeration tools registered | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration | Schemas exported for provider-visible tools | `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Availability predicate | Phase-gated tool availability | `invokeTool` availability path in registry |
| Handler | Planting handler debits 2.5 bu/ac seed via 32 lb/bu bridge | `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` |
| Engine mutation | Stand created with oats GDD 4.4/29/1100, 0.85 stand | `src/farmbench/engine/phenology.ts#createCropStand` |
| Scheduler/Night caller | Night tick advances stands, moisture, spoilage clocks | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Stand, field, work-order, grain/straw lot state persisted | `cropStand.cropId = oats`, lot `cropId = oats` |
| Observation/alert | Window/frost alerts disclose deadlines | `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop` |
| Recovery action | Replant/spray/dry/dispose tools reachable | `src/farmbench/engine/timing-curves.ts#replantTriggered` |
| Ledger/settlement | Seed (bu), N, fuel, drying post once | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass — all omission classes have a public or Night entry point.
Evidence class: source-verified.
