# Gate 1 - Triggerable and reachable

Public `manage_bees`, work-order/spray and Night paths must reach starvation, mite, dearth, queen,
drift and contract cases.

| Trace item | Evidence |
|---|---|
| Public tool | `manage_bees` (tools/livestock/apiary.ts:46) with actions dispatched in registry-livestock-bees*.ts / registry-apiary-*.ts. |
| Establish / split | `allocateColonyId` (apiary-gates.ts:48), establish writer (registry-livestock-bees.ts:300), split (registry-livestock-bees-actions.ts:1025, 1097). |
| Harvest / sale | registry-apiary-harvest.ts (grade at 249-258, 410-411); hive sale/dispose (registry-livestock-bees.ts:224-225). |
| Contracts | `manageApiaryContracts` (registry-apiary-contracts.ts); booking fee share at 439. |
| Engine mutation | `updateColony` (bees.ts:418-447), `settleApiaryWinterAndStorage` (bees-winter-storage.ts:14-144). |
| Scheduler/Night | Apiary night settlement is called from the livestock/system tick (bees.ts `createApiarySystem`, 971+). |
| Persisted / invariants | `ApiaryState` (bees.ts:256-315), `apiaryColonyHighWater` (apiary-gates.ts:8-13). |
| Observation | `apiaryAlerts` (bees.ts:844+), `get_apiary_quality` (tools/registry/foundation.ts). |

## Verdict: Partially functional
The establish, split, harvest, contract, upkeep, sell-hive and dispose paths are reachable and wired.
Exhaustive per-action enumeration of every `manage_bees` branch was not performed, so completeness of
all advertised actions is not asserted. No dead core loop was found on the traced paths.
