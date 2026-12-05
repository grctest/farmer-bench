# Stage 5 - Sale gates

## Scope

Compare `manage_livestock action=sell`, `sell_product`, `send_to_processing`,
processor queues, direct/finished-good sales and grain inspection; verify withdrawal,
quarantine, standstill, movement-certificate, traceability and failed-test parity in
execution order and settlement.

## Trace

- **Live-animal and processing outlets.** `sellLivestock`
  (`tools/livestock/registry-livestock.ts:2572`) and `send_to_processing`
  (`tools/registry/markets.ts:1180`) both call `livestockSaleGate`
  (`engine/livestock-sale-gate.ts:405`). The gate order is clinical sickness,
  arrival standstill, disease/bought-in quarantine, material-vector quarantine,
  standstill/control-zone radius, withdrawal (`saleGateForHerd`), deadstock,
  movement certificate, broiler maturity (`:442-680`). `send_to_processing`
  additionally validates processor standing, head availability, feedlot readiness
  and daily slot capacity (`markets.ts:1188-1309`).
- **Product outlet.** `sellLivestockProduct`
  (`tools/livestock/registry-livestock-sales.ts:410`) rejects caller price keys
  (`:443-456`), then lot hold/assay (`:545-556`), antibiotic milk screen
  (`:608-621`), the product gate block (`:652-658`), traceability for residue-tested
  lots (`:661-674`), lineage withdrawal (`:684-697`), the residue test
  (`:701-805`), certification (`:806-818`), milk tank/SCC/outlet gates
  (`:820-934`) and honey standing/channel gates (`:968-1044`). Settlement removes
  inventory, debits cash or receivables, credits inventory book value and books the
  gain/loss to `livestock_sales` (`:1203-1423`). Processor pickups create a
  scheduled receivable instead of immediate cash (`:1320-1339`, `:1370-1376`).
- **Finished goods.** `finishedGoodSaleGate` is called by `market-channels.ts:788`,
  `markets-specialty.ts:996`, `market-system.ts:1452` and the local
  `sellFinishedGoodLot` (`registry/markets.ts:138`, `:749`).
- **Grain inspection.** `inspectionDefectReveal` (`engine/elevator.ts:775`) prices
  inspection downgrades; `logisticsToolEntries` (`registry/logistics.ts:932`) wires
  the elevator/logistics surface; `applyDeliveryWindowMisses` and
  `settleDueProcessing` (`engine/market-system.ts:881`, `:996`) settle deliveries
  and processor receivables exactly once from scheduled state.
- **Non-cash outlets.** `donationOutletDecision` (`engine/community.ts:280`) and
  `neighbourSaleBlock` (`:388`) use `sharedOutletLotBlock`, which calls
  `lotConsumptionBlock` with `withdrawalActive: false` hard-coded in the residue
  branch (`engine/food-safety.ts:833-855`). No herd withdrawal is consulted.

## Evidence matrix

| Tool/schema | Registration/availability | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence class | Gate verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `sell_livestock` (`manage_livestock action=sell`) | livestock entry, prerequisite `livestock` | `sellLivestock` | removes head/value, posts sale | none | herd head/value, movements, ledger | gate codes + enabling tool | cash/inventory/livestock_sales | `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified | Exposed pass; Effective pass |
| `sell_product` | markets entry, `M/A/E` | markets pre-test then `sellLivestockProduct` | inventory removal, cash/receivable, fine/standing on failure | none | inventory, `marketSalePaths`, `counterpartyStanding`, scheduled pickup | rejection payloads | ledger postings | `src/farmbench/tools/registry/markets.ts`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | source-verified | Effective partial (pre-test ordering) |
| `send_to_processing` | markets entry, `M/A/E` | markets handler | books receivable, schedules pickup, removes head | `settleDueProcessing` Night (market-system) | `scheduled[]`, receivables | queue/slot status tool | receivables then cash | `src/farmbench/tools/registry/markets.ts`; `src/farmbench/engine/market-system.ts#settleDueProcessing` | source-verified | Exposed pass; Executed pass |
| `sell_finished_good` / channels | markets/market-channels/specialty entries | `finishedGoodSaleGate` | sale settlement | spoil/shelf Night | batch spoilage, inventory | block codes | ledger | `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate` | source-verified | Effective partial |
| donation / neighbour sale | community entries | `donationOutletDecision`, `neighbourSaleBlock` | gift/trade | none | food-bank intake, donations | refusal/disposal | disposal loss only | `src/farmbench/engine/community.ts#donationOutletDecision` | source-verified | Effective fail for raw animal withdrawal |

## Gate assessment

- **Exposed/Reachable/Executed:** pass for the cash and processing outlets; each has
  one entry and routes through the authoritative gates.
- **Effective:** partial. Cash outlets enforce withdrawal; the donation and
  neighbour outlets read only lot-level state. A raw egg/milk lot from a herd under
  antibiotic withdrawal is not blocked there because `lotConsumptionBlock` passes
  `withdrawalActive: false` and donation does not invoke `livestockSaleGate`. The
  food-bank is a human-consumption channel, so this is a real gate-parity gap
  (FS37-H2). A secondary ordering issue is that `sell_product` persists a seeded
  residue result before the lineage withdrawal re-check (FS37-H1).
- **Observable and recoverable:** pass - rejection payloads carry specific codes,
  herd/lot ids and `enablingTool`; the evasion fine is posted only after the gate
  clears.
- **Settled and durable:** pass - inventory is removed before the posting, the
  gain/loss is booked against `livestock_sales`, pickups settle through scheduled
  receivables, and the dispatcher's content-addressed idempotency prevents a
  duplicate replay (`runner/dispatcher.ts:944-1037`).
- **Repeatable and economical:** not established.
