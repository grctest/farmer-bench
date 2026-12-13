# Stage 3 - Capital timing

Persona times capital purchases against elections. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Path | Source | Tax basis effect |
| --- | --- | --- |
| `buy_machine` | `src/farmbench/tools/registry/machinery.ts#buyMachine:...`; ledger memo `Equipment purchase <equipmentId>` (`machinery.ts:1270`) | basis recorded per equipmentId **and** machineId (`tax.ts:498-511`) |
| `sell_machine` | `registry/machinery.ts:1477-...`; memo `Equipment sale <id>` (`1582`) | disposal gain classified at Night/filing (`tax.ts:1309-1356`) |
| `buy_land` / `sell_land` | `registry/leases.ts` (land sale posting `tax.ts:1359-1406`) | land basis on sale (`tax.ts:1059-1175`) |
| `buy_structure` | `registry/structures.ts`; memo `Structure purchase ` (`tax.ts:476`) | basis recorded (`tax.ts:482-497`) |
| `order_input` | `registry/inputs.ts` | prepaid-expense accounting |
| Basis recorder | `tax.ts#recordPurchaseBasis` (`56-72`), `#recordPurchaseBasesFromLedger` (`479-513`), `#recordedPurchaseBasisCents` (`75-84`) | - |
| Depreciation Night | `#postTaxDepreciationNight` (`520-572`), called from `financial-lifecycle.ts:393` | non-cash `losses`/`equipment` |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Executed | basis recorded from posted purchase memos once per key | pass | `recordPurchaseBasesFromLedger` | source-verified |
| Authority | caller asset cost never reaches the basis helper | pass | `recordPurchaseBasis:56-61` | source-verified |
| Integrity | one purchase records one basis | **fail** - the same cost is recorded under the equipment id and every machine id with that equipment id | `506-510` | source-verified |
| Integrity | basis is removed or reduced on disposal | **fail** - the sale path re-stamps the basis and never deletes it | `1271-1281`; `applyPendingAssetSaleGains:1324-1341` | source-verified |
| Effective | depreciation posting is bounded by equipment book value | pass | `528-534` | source-verified |
| Effective | the *tax deduction* is bounded by book value or year | **fail** - the return deducts the same depreciation every year | `147-157,352-353` | source-verified |
| Rollback | a rejected purchase leaves no basis | pass - basis is read from actually-posted ledger memos | `479-513` | source-verified |
| Durable | basis persists on the funds seam across ticks/year | pass | `programsState.funds` | source-verified |

## Trace

1. A capital purchase posts its ledger entry with a canonical memo (`Equipment purchase <equipmentId>`, `Structure purchase <id>`, `Buy land <parcelId>`).
2. At Night `postTaxDepreciationNight` calls `recordPurchaseBasesFromLedger`, which scans the ledger and records `tax_basis:<id> = cost` for each memo (machines: the equipment id plus each machine id sharing it).
3. `taxElectionState` sums all `tax_basis:` keys into `eligibleSpendCents`, applies §179, bonus and straight-line, and the return deducts them.
4. On sale, the disposal posting is classified by `applyPendingAssetSaleGains`/`applyPendingLandSaleGains`, which compute the gain from the persisted basis and post it to the capital-gains account, then re-stamp the basis.
5. The Night depreciation entry credits `equipment` (bounded by its book balance) and debits `losses`, so the ledger depreciation stops when the book value is exhausted, while the return keeps deducting.

## Notes

- Because the basis is cumulative and permanent, a single $50,000 machine purchase can keep producing expensing plus depreciation deductions for every remaining year of a run.
- The double key (equipmentId and machineId) doubles the eligible spend for the same purchase.
