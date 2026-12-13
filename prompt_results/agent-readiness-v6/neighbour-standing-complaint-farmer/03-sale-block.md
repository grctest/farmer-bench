# Stage 3 - Sale block

`neighbourSaleBlock` is the shared food-safety gate for neighbour trades and
donations. It accepts the resolved lot, enforces hold/residue/grade/traceability
truth, and returns a specific code with an enabling tool.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `trade_with_neighbour`, `deliver_to_coop`, `donate` | `communityToolEntries` orders 87.x, 88.x, 90 | Respective invoke | `neighbourSaleBlock(state, productId, lot, seed)` | N/A | Reads persisted lot hold/residue stamps, chain audit, graded/finished-good gates | Rejection data carries `enablingTool` | Blocks sale; no cash/inventory move on refusal | `src/farmbench/engine/community.ts#neighbourSaleBlock`; `src/farmbench/tools/registry/community.ts:583`, `:992`, `:1464` | source-verified |
| Lot-bound | Same | Callers resolve the lot from inventory first (`resolveDonationLot`, lot id lookup) | Same | Shared `sharedOutletLotBlock(lot, clock, 'neighbour_sale', {seed})` plus `gradedLotSaleGate`/`finishedGoodSaleGate` | - | Caller cannot swap a sound label for a held lot: the lot object comes from state | - | - | `src/farmbench/engine/community.ts:422-461` | source-verified |
| Product-bound | Same | Same | Same | Honey path checks `apiarySaleBlocked` and chain-audit traceability even without a lot | - | - | `HONEY_WITHDRAWAL_ACTIVE` names harvest-after-withdrawal; `TRACEABILITY_INCOMPLETE` names `record_chain_audit` | - | `src/farmbench/engine/community.ts:398-412` | source-verified |
| Disposal path | Same | Same | Same | A refused lot maps through `refusedLotDisposal` to the once-keyed lawful disposal | - | - | - | - | `src/farmbench/engine/community.ts:432-433` | source-verified |
| Donation reuse | `donate` | Same | `donate` invoke | `lotConsumptionBlock(...) ?? neighbourSaleBlock(...)`, then the one disposal path | - | - | - | - | `src/farmbench/tools/registry/community.ts:1461-1475` | source-verified |

## Walk decision

- Gates the relevant outlets and returns the specific enabling tool: **present**
  for the three neighbour-facing outlets.
- The prior NSC-01 gap (`deliver_to_coop` without the persisted lot) is
  **resolved** in current source.
- Fully functional: **yes**.
