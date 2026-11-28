# Stage 2 — Balancing (Fully functional)

`manage_livestock action=minerals` and its aliases debit inventory, clear deficiencies and change health through the native engine path.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | aliases `minerals`/`mineral`/`mineral_supplement`/`supplement_minerals` (`registry-livestock-followups.ts:1377-1380`) |
| Executed | Pass | source-verified | `mineralBalancingDose`/`supplementMinerals`/`applyMineralTick` (`livestock-nutrition.ts`); positive `quantityKg`, accepted `mineral-mix`/`sheep-mineral` (`:607-608`) |
| Effective | Pass | source-verified | inventory debit, `clearDeficiencies`, health change, Night reserve consumption |

## Trace

`mineralsFollowup` (`followups.ts:596`) validates `inventoryLotId` and `quantityKg`, debits inventory and applies the supplement. Sheep cross-use of the cattle bag is gated to a copper-toxicity outcome rather than a silent refusal (stage 4). No open finding.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Mineral dosing live | source-verified | `livestock-nutrition.ts#supplementMinerals`, `followups.ts:596` |

No open finding. No runtime probe.
