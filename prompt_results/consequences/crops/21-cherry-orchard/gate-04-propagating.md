# Gate 04 — Propagating (Cherry orchard (`cherry`))

Gate 4 passes only when effects reach the NAV structure, owner-hour and labour capacity, other blocks, fruit lots, lien holders, and successor field use through real callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Block neglect couples to structures, labour, lots, and liens | src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries |
| Registration/availability predicate | Owner-hour cap shared across blocks | src/farmbench/tools/registry/perennial-blocks.ts#perennialCapacityGate |
| Handler | Capacity and lien handlers carry the coupling | src/farmbench/tools/registry/perennial-blocks.ts#chargePerennialHours; src/farmbench/engine/perennial-blocks.ts#lienSaleGuard |
| Engine mutation | MISSING — no disease state in the block module and no `cherry` rotation host group, so no biological spread path | MISSING — disease state in src/farmbench/engine/perennial-blocks.ts; `cherry` absent from src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS |
| Scheduler/Night caller | Monthly structure wear propagates to NAV; no frost or pathogen Night caller for blocks | src/farmbench/engine/finance/household-night.ts#structuresWearNight |
| Persisted state | NAV structure, shared labour cap, other blocks, fruit lots, liens | src/farmbench/engine/perennial-blocks.ts#blockStructureId |
| Observation/alert | Alerts name the affected block but cannot name a disease or frost path | src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts |
| Recovery action | Remove releases salvage at resale basis only | src/farmbench/engine/perennial-blocks.ts#removeBlock |
| Buyer/disposal gate | Lien guard propagates encumbrance to sale | src/farmbench/engine/perennial-blocks.ts#lienSaleGuard |
| Ledger/NAV settlement | Shared costs post once; no compounding across blocks | src/farmbench/engine/scoring.ts#computeNav |

Verdict: Not functional

Evidence class: source-verified
