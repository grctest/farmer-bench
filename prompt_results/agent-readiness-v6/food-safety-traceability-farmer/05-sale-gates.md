# Stage 5 - Sale gates

Planned season: seed `1`, ruleset `realism_v1`, opening scenario `standard`, horizon 365 days /
1,460 ticks. No run was executed.

## Stage verdict

**Partially functional.** Every live-animal and livestock-product outlet does route through
`livestockSaleGate`, which enforces clinical sickness, arrival standstill, quarantine, material-vector
exposure, HPAI control zones, treatment withdrawal, deadstock and movement certificates in a stable
order. Parity between outlets does **not** hold: the two processor-delivery surfaces enforce
different residue and lot-safety checks, and `sell_product` removes head from the first matching herd
while silently ignoring the requested `herdId`.

## Evidence matrix

| Outlet | Public tool / action | Gate(s) actually applied | Settlement | Exact source symbol | Evidence class | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Live animals | `manage_livestock action=sell` | `liveHeadSaleGateBlock` -> `livestockSaleGate` (clinical, standstill, quarantine, vector, zone, withdrawal, deadstock, certificate, maturity) -> lot food-safety hold -> honey hold | cull value from state; commission; transport welfare | `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock` | source-verified | Pass |
| Live animals | `cull_livestock` | forwards the same engine gate code (deadstock explicit) | engine cull value + transport | `src/farmbench/tools/registry/animal-care.ts#animalCareEntries` | source-verified | Pass |
| Products | `sell_product` | residue test/fine **first**, then `sellLivestockProduct`: honey block -> lot food-safety -> traceability -> withdrawal block -> residue replay -> milk/SCC/tank -> welfare/certification | catalog price, inventory removal, optional head removal | `src/farmbench/tools/registry/markets.ts` order 52; `registry-livestock-sales.ts#sellLivestockProduct` | source-verified | **Partial** |
| Products | `sell_direct` (livestock branch) | `apiarySaleBlocked` -> `sellLivestockProduct` (full gate) | channel premium + labour | `src/farmbench/tools/registry/market-channels.ts` | source-verified | Pass with honey caveat |
| Processor | `send_to_processing` | `livestockSaleGate` -> processor readiness/slot/welfare/transport; **no** residue buyer test, **no** `lotFoodSafetyBlock` | receivable booked, head removed, slot ledger | `src/farmbench/tools/registry/markets.ts` order 66 | source-verified | **Fail** |
| Processor | `manage_livestock action=processor_delivery` | `livestockSaleGate` -> lot food-safety hold -> `livestockResidueTest` -> welfare floor -> weight/grade/acceptance | head/value removal, payable | `src/farmbench/tools/livestock/registry-livestock-depth.ts` lines 512-700 | source-verified | Pass |
| Processor queue | `manage_livestock action=processor_queue` | read-only slot plan from herd state | none | `registry-livestock-depth.ts#manageProcessorQueue` | source-verified | Pass |
| Finished goods | `sell_product` (processed branch) -> `sellFinishedGoodLot` | spoiled/expiry, traceability, batch withdrawal, live matching withdrawal, lien, graded lot | register price, lot removal | `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` | source-verified | Pass |
| Finished goods | `sell_direct` (finished branch) | `finishedGoodSaleGate` then `sellSpotLot` | channel price | `market-channels.ts` lines 848-904 | source-verified | Pass |
| Grain | `settle_elevator` (with `schedule_delivery` + `haul_load`) | receiving inspection (`inspectionDefectReveal`), bin-mix grade, mycotoxin sample, quality refusal, delivery-window obligation | settlement ticket reconciled to posted cash; once per ticket | `src/farmbench/tools/registry/logistics.ts`; `src/farmbench/engine/elevator.ts#inspectionDefectReveal` | source-verified | Pass |
| Delivery window | Night `applyDeliveryWindowMisses` | removes the missed booking, docks buyer standing, posts 8c/bu penalty | cash debit | `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` | source-verified | Pass (penalty not cash-clamped) |
| Processing receipt | Night `settleDueProcessing` | due `processing` scheduled items only | receivable -> cash, item removed (once) | `src/farmbench/engine/market-system.ts#settleDueProcessing` | source-verified | Pass |

## Gate order (live-animal and product)

`livestockSaleGate` evaluates, in order:

1. persisted `clinicalSick` (hard refusal, first so no label clears it);
2. arrival standstill from purchase movements;
3. disease quarantine, then bought-in `quarantineUntilDay`;
4. active material-vector episode and fresh pending marker;
5. HPAI standstill radius and control zone (poultry fails closed when distance is unresolved);
6. `saleGateForHerd` withdrawal (group courses + per-animal stamps);
7. dead individuals (deadstock);
8. movement certificate;
9. broiler maturity;
10. unreported-movement evasion fine, posted only on an otherwise allowed sale.

That order is deliberate and is consistent across the live-animal, cull and processor outlets.
`enablingTool` maps each refusal to a registered tool through
`livestockSaleEnablingTool`.

## Defects found in this stage

### FS-37-04 - processor-delivery parity gap

`send_to_processing` (markets) never calls `livestockResidueTest` and never checks
`lotFoodSafetyBlock` for the cull product lots it pays for, while
`manage_livestock action=processor_delivery` does both. The same animals can therefore leave through
the less-guarded door. Severity: High.

### FS-37-16 - `sell_product` silently ignores `herdId`

`sellLivestockProduct` never reads `herdId`/`herd_id`; when a head-removing cull product is sold it
picks the first herd of that species with enough head. The argument is neither honoured nor echoed
in `ignoredArgs`. `send_to_processing` does honour `herdId`. Severity: Medium (wrong herd can lose
head).

### FS-37-17 - one production `sell_honey` verb is not implemented

`apiary.ts` checks the honey hold for `sell_honey`/`sell`/`trade`, then `manageBees` falls through to
`VALIDATION_ERROR` because no honey-sale action exists. The real honey outlet is `sell_product`,
which is livestock-gated (see FS-37-18). Severity: Medium.

### FS-37-18 - `sell_product` is hidden on an apiary-only farm

`availableToolsForState` hides the nine `LIVESTOCK_ONLY_TOOLS` unless `hasDomain(state,'livestock')`,
with an exception only for value-added inventory. An apiary with honey but no herd cannot see the
one tool that can sell it. Severity: Medium.

### H-37-1 - lineage-specific withdrawal can be missed

Preserved prior id. `matchingWithdrawalActive` falls back to `PRODUCT_RESIDUE_SPECIES[productId]`
whenever source herd ids are absent, and several callers pass only the top-level `sourceHerdId` or
nothing:

- `get_food_safety_status` passes nothing;
- `get_residue_status` passes `origin.herdId` + `sourceHerdId` but not the `processedFromLotId` chain;
- `gradedLotSaleGate` passes `sourceHerdId` only;
- `processValueAddedBatch` passes `sourceHerdId` only;
- `matchingResidueHerds` returns `[]` for `processed_*` with no ids.

A treated source herd whose species is not in the product's table (e.g. a dairy source for `beef-calf`)
is missed whenever lineage is not fully resolved. `sellLivestockProduct` itself does use the full
`lotWithdrawalProbe`, which is why the sale gate is stronger than the readouts. Severity: High.

## Runtime status

Not re-probed. No envelope, head removal or settlement was executed; the outlet matrix is read from
current source.
