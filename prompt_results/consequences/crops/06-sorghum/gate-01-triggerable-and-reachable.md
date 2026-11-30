# Gate 01 — Triggerable and reachable (sorghum)

Gate statement: Every sorghum omission (Jul 5 planting into the Oct frost tail, explicit-0.65 drought, heat above 38 °C, wet Oct harvest, no harvest, damp bin) is reachable through a public order or Night path.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Plant/harvest/spray/store orders registered | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration | Schemas exported | `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Availability predicate | Window deadlines admit late (penalised) planting | `src/farmbench/tools/work-order-planning.ts#plantingWindowDeadlines` |
| Handler | Planting handler creates sorghum stand | `src/farmbench/engine/phenology.ts#createCropStand` |
| Engine mutation | Frost-tail kill via kill factor | `src/farmbench/engine/timing-curves.ts#frostKillFactor` |
| Scheduler/Night caller | Night tick advances GDD/stress/spoilage | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Stand GDD/stage, stress, lot state persisted | `cropStand.cropId = sorghum` |
| Observation/alert | Late-window and frost-tail warnings | `src/farmbench/tools/work-order-planning.ts#plantingFrostStandFails` |
| Recovery action | Replant/dry/dispose reachable | `src/farmbench/engine/timing-curves.ts#replantTriggered` |
| Ledger/settlement | Seed/N/fuel post once | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass — frost-tail and explicit-drought cases are reachable.
Evidence class: source-verified.
