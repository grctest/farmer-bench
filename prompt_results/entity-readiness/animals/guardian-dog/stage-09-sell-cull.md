# Stage 9 — When to sell, cull and price by grade: not applicable

**Verdict:** Fully functional (source-verified; no runtime probe).

## Evidence matrix

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| Sale rejection | `livestockSaleGate` → `{ allowed: false, code: 'WORKING_ANIMAL_NOT_SALEABLE' }` for `guardian_dog` | `engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified, committed-artifact |
| All sale outlets share the gate | `sell_livestock` (registry-livestock.ts:2698), `cull`/`auction` (registry-livestock-sales.ts:424/1521), markets.ts:2013, animal-care.ts:1307 | those files | source-verified |
| Enabling tool | `livestockSaleEnablingTool('WORKING_ANIMAL_NOT_SALEABLE')` → `'manage_predation action:assign_guardian'` | `engine/livestock-sale-gate.ts` | source-verified |
| Non-destructive | Gate returns before any ledger/head mutation; rejection data includes herdId/species/reason | `livestockSaleGate` | source-verified |
| Removal is disposal/transfer only | Dead stock via `manage_predation action=dispose` (render/compost/bury) or `husbandry_task action=dispose`; there is no live-sale outlet | `engine/predation.ts#chooseDisposalMethod` | source-verified |
| Replacement cost | Re-buy priced at catalog 40,000¢/head (`buy_livestock`); no salvage value | `registry-livestock-sales.ts#buyLivestock` | source-verified |
| Transport welfare only on live transfer | `transportWelfare` is called from `livestock-processing.ts` `processorDeliveryAcceptance` path, which is reached only after the sale gate passes | `engine/livestock-welfare.ts#transportWelfare`; `livestock-processing.ts` (~1167) | source-verified |
| NAV | `livestockNavValueCents` keeps the dog at book value adjusted by health/condition; no cull quote → no sale value | `engine/zone-observability.ts#livestockNavValueCents` | source-verified |
| Committed regression | `tests/unit/w2-sale-gates.test.ts` asserts sale/cull/auction return `WORKING_ANIMAL_NOT_SALEABLE` for guardian_dog | committed-artifact (not executed) |

## Trace

Selling, culling or auctioning a guardian dog calls `livestockSaleGate`; the
`workingAnimalNotSaleable` branch triggers `WORKING_ANIMAL_NOT_SALEABLE` with no
state change. Removing a dog from the farm is a dead-stock disposal (fee) or leaving
the herd at head 0, not a graded sale. Replacement decisions are priced at the
catalog's 40,000¢/head. `transportWelfare` is unreachable for dogs because the
processor path is gated first.

## Gaps

- No path pays cash for a dog (no money mint).
- `transportWelfare` is a generic helper; no dog-specific branch was needed.
