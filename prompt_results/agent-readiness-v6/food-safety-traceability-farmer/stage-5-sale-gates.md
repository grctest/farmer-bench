# Stage 5 — Sale gates

Compare `manage_livestock action=sell`, `sell_product`, `send_to_processing`, processor
queues, direct/finished-good sales, and grain inspection; verify withdrawal, quarantine,
standstill, movement-certificate, traceability, and failed-test parity in execution
order and settlement.

## Tools / symbols

- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
- `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock`
- `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `#sellFinishedGoodLot`
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`
- `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock`, `#lotConsumptionBlock`

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | each outlet registered once | source-verified |
| Reachable | herd/lot prerequisites | source-verified |
| Executed | gate runs before settlement | source-verified |
| Effective | withdrawal/hold/quarantine/grade read from state, not caller | source-verified |
| Observable | typed block codes + enabling tools | source-verified |
| Settled/durable | once-only cash; persisted residue results | source-verified |
| Repeatable | duplicate posting prevented by lot removal / once keys | source-verified |

## Trace

- **Shared outlet vocabulary:** `sharedOutletLotBlock` (`food-safety.ts:904-923`) delegates
  to `lotConsumptionBlock` (`:816-857`) plus the bushel-only gate for insurance/salvage/
  collateral.
- **Caller labels ignored:** `LOT_OUTLET_OVERRIDE_KEYS` (`:598-609`) are echoed, never
  applied; `ignoredLotOutletArgs` (`:612-617`) surfaces them.
- **Herd outlets:** `livestockSaleGate` reads withdrawal truth via
  `checkLivestockSaleAllowed` (`livestock-health.ts:200-244`).
- **Finished goods:** `finishedGoodSaleGate` (`value-added-processing.ts:434-469`) checks
  spoilage, lineage, inherited withdrawal.
- **Raw-lot withdrawal scoping:** `matchingWithdrawalActive` falls back to species-wide
  when `sourceHerdIds` is empty (`food-safety.ts:91-99`) → H-37-1.
- **Test-before-gate ordering:** the buyer test is embedded in the sale, and hold/quarantine
  are checked first by `lotGradeHoldQuarantineBlock` (`:547-582`).

## Assessment

**Partially functionally.** Outlets share one authoritative gate and ignore caller overrides,
but raw-lot withdrawal scoping is inconsistent (H-37-1), so parity across outlets depends
on whether each outlet resolves source herd ids.
