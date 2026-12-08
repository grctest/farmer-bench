# Stage 01 — Identity, catalog and acquisition

**Stage question:** Does `subsoiler` resolve once as a tillage T1 `till` implement with 900,000¢/472,500¢/20,250¢, a 7-day lead, 150 hp and 3 m, and does a purchase activate only after the lead while a lease never becomes a free permanent asset?

**Evidence base:** source-verified. No runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Location | Evidence class | Verdict |
|---|---|---|---|
| One row, tillage/T1/tractor, 150 hp, 3 m, speed 5 kph, `["till"]`, lead 7 | `src/farmbench/catalog/data/equipment.json:357-381` | source-verified | true |
| Prices 900,000 / 472,500 / 20,250 | same row | source-verified | true |
| Lead time read from catalog | `engine/machinery.ts:652-670` (`equipmentLeadTimeDays`) | source-verified | true |
| Delivery gate blocks early activation | `engine/machinery.ts:694-703` (`machineDelivered`); `registry-work-order-activation.ts:216-222` | source-verified | true |
| Used arrives condition 58, immediate | `engine/machinery.ts:639`; `tools/registry/machinery.ts:1154-1156` | source-verified | true |
| Lease 12 months, repossessed at expiry, not sellable | `tools/registry/machinery.ts:1653`; `:1470-1478` | source-verified | true |
| Second buy refused (not in starting fleet) | `tools/registry/machinery.ts:607-613` | source-verified | true |

## Trace

`get_machinery_status` -> `buy_machine`/`lease_machine` -> lead/horizon check -> `availableYearIndex/availableDay` -> `machineDelivered` gate at activation -> persisted machine -> NAV.

## Specifics and gaps

- Unlike the starting-fleet implements, a second `subsoiler` purchase is refused with `DUPLICATE_EQUIPMENT`, so COMMON-01 does not apply here.
- A used listing bypasses the 7-day lead (`leadTimeDays = used ? 0`), which is consistent with a used unit sitting on the lot.
