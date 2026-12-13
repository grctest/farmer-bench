# Gate 7 — Recoverable at real cost

The advertised enabling action is callable with its schema, bounded and charged once. Evidence class: **source-verified**.

| Enabling tool | Schema (declared) | Availability | Charge | Once-only |
|---|---|---|---|---|
| `manage_livestock` | `herdId`, action, product, dose/route | herd domain | vet/product | treatment id per herd/tick |
| `get_food_safety_status` | none | always | 0 | read |
| `sample_lot` | `lotId` | markets-specialty | 1,500 c | once-only tool |
| `schedule_maintenance` | `machineId` | phase E, service due | 2% + 12,000 c at Night | `maintenanceScheduled` |
| `repair_machine` | `machineId`, `conditionGain`, `vendor`, `workerId`, `express` | machinery domain | parts + labour | `repairLedgerOnceKey` |
| `manage_shop` | `action`, `machineId`, `partId` | shop domain | part + labour | job `complete` |
| `schedule_delivery` | `lotId`/product, day | logistics | booking | scheduled id |
| `appeal_contract_default` | `buyerId` | market channels | 0/penalty | outcome record |
| `get_market_standing` | `buyerId` | always | 0 | read |
| `spray_field` | field, product, acres | field work | input + operation | order id |
| `plant_field` | field, crop, acres | field work | seed + operation | order id |
| `report_crop_loss` | policy, loss day, documents | insurance | 0 | claim key |
| `sell_spot` | crop, quantity, lotId | evening | friction | sale / no once key needed (lot consumed) |

Every advertised tool is registered. The one advertised tool that is not *callable in the state that advertises it* is `sell_spot` after bankruptcy (F12-01). All paid actions are once-keyed or consume the entity they act on.

## Verdict

Gate 7 passes except for the forced-window hint reachability (F12-01).
