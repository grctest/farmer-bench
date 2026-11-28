# Stage 2 — Capability and compatibility

**Entity:** `ROOT-STORAGE-n` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `store_root_crop` (`storage.ts:1864`); `configure_root_store` (`:2260`) | source-verified |
| Handler | `registry/storage.ts:166-167,349-354,372` (root units/overflow) | source-verified |
| Engine mutation | `storage-logistics.ts#rootQuantityCwt:79`, `#rootOccupancyCwt:190`, `#storageOverflowBu:546` | source-verified |
| Crop scope | grain-handling root profile (`grain-handling.ts` handling_class `'root'`) | source-verified |
| Invariant / observation | `tick.ts:103`; `observe-views.ts:395,400` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| cwt/t/short_ton integer-safe conversions | `storage-logistics.ts:79` | source-verified | Effective | PASS |
| Potato/sugar-beet accepted; grain refused by live gate | `registry/storage.ts` root handlers + crop scope | source-verified | Reachable | PASS |
| Capacity persisted and read by fill path | `storage.ts:166-167,349-354` | source-verified | Executed | PASS |
| Caller-supplied weight cannot bypass capacity | `storage.ts:372` overflow gate | source-verified | Reachable | PASS |
| Crop scope observable | `observe-views.ts:395,400` | source-verified | Observable | PASS |

**Gates:** all PASS.

**Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
