# Gate 01 — Triggerable and reachable

A public tool, Night tick or disposal choice can create each condemned, contaminated, spoiled,
unsafe or dead-stock state.

| State | Public path | Evidence |
|---|---|---|
| Contaminated eggs | floor collection → `dispose_contaminated_eggs` | source-verified `species-husbandry.ts:121`, `food-safety.ts:737` |
| Unsound/held lot | hold, residue, quarantine from Night/tools | source-verified `food-safety.ts:547-580` |
| Dead stock | animal death → `chooseDisposalMethod` | source-verified `predation.ts:531`, `tools/registry/predation.ts:108` |
| Spill / notice | waste Night tick | source-verified `waste-system.ts:443`, `lending-night.ts:181` |
| Refused donation / forced sale | gift or forced sale of a refused lot | source-verified `community.ts:282-304`, `market-channels.ts:159-204` |
| Insurance claim | loss → claim tool | source-verified `insurance.ts:940,971,1227,1282` |

Registration flows through `TOOL_REGISTRY` → `availableToolsForState` → `invokeTool`.
Verdict: **pass** (source-verified reachability).
