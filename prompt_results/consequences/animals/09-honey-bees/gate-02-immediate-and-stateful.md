# Gate 2 - Immediate and stateful

First material effect must change persisted colony health/population/mite/feed/queen/taint,
contract, lot, notice or liability.

| Trace item | Evidence |
|---|---|
| Public tool | `manage_bees` actions (apiary.ts:46). |
| Handler | `updateColony` (bees.ts:418-447); `settleApiaryWinterAndStorage` (bees-winter-storage.ts:14-144); hive sale/dispose (bees.ts:1897-2011). |
| First persisted effect | `population` reduced by mortality (422-425); `honeyKg` accrued from nectar x health (426-431); `miteLevel` grown with health feedback, clamped 1 (432-439); `healthPct` debited 0.5 when `miteLevel > MITE_HEALTH_DEBIT_THRESHOLD` else +1 (436-446). |
| Winter/storage | starvation debits health/population after grace (77-88); smoke taint accumulates (90-106); storage days/temp/humidity roll forward (107-142). |
| Persisted / invariants | `ApiaryState` fields (bees.ts:256-315); colony `B-<n>` ids unique via high-water (apiary-gates.ts:42-59). |
| Ledger | Feed/treatment/harvest/sale postings through `postLedgerEntry` (e.g. dispose 1911-1922, sell 1978-1988). |

## Verdict: Fully functional
Each first effect lands in persisted colony fields or the ledger, not a notice; ids are allocated
monotonically so a lost id is never reused.
