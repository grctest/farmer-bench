# Stage 2 — Capability and compatibility

**Entity:** `barn` / `machine_shed` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `place_livestock`, `lay_up_machine`, structure status | source-verified |
| Handler | `registry/housing.ts:326,332`; `registry/machinery-logistics.ts:1104` | source-verified |
| Engine mutation | `infrastructure-assets.ts#barnCapacityLossHead:675`, `FAILED_BARN_CAPACITY_LOSS_HEAD:665`; `machinery-system.ts#coveredShedForNightLayUp:1564` | source-verified |
| Catalog implement IDs | `parseEquipmentCatalog` (`catalog/equipment.ts:177`) | source-verified |
| Observation / invariant | `observe.ts:2377`; `tick.ts:103` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Barn capacity gates livestock stocking | `registry/housing.ts:326,332` | source-verified | Reachable | PASS |
| 20-head loss live on failure | `infrastructure-assets.ts:665,675` | source-verified | Effective | PASS |
| Shed accepts implements for lay-up | `machinery-system.ts:1564`; `registry/machinery-logistics.ts:1104` | source-verified | Executed | PASS |
| Stored machine weathers differently from outside | `infrastructure-assets.ts:870+`, `machinery-system.ts:1688+` | source-verified | Effective | PARTIAL (BS-01 storm) |
| Caller cannot overstock / invent implement | housing gate + `parseEquipmentCatalog` | source-verified | Reachable | PASS |

**Gates:** Exposed/Reachable/Executed PASS · Effective PARTIAL · Observable/Settled/Repeatable PASS.

**Findings:** BS-01 (carries from stage 8).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
