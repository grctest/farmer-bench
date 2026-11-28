# Stage 5 — Operation and capacity

**Entity:** `ROOT-STORAGE-n` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `store_root_crop`, draw/feed diversion (`registry/storage.ts`) | source-verified |
| Handler | `storage.ts:166-167,349-354,372` | source-verified |
| Engine mutation | `storage-logistics.ts#rootQuantityCwt:79`, `#rootOccupancyCwt:190`, `#storageOverflowBu:546`; `crop-quality.ts:1005` Night loss | source-verified |
| Invariant / ledger | `tick.ts:103`; `ledger.ts:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Fill/draw change cwt by integer amounts | `storage.ts` root handlers + invariant | source-verified | Settled | PASS |
| Overfill refused with specific code | `storage.ts:372` | source-verified | Recoverable | PASS |
| 1–12%/30d loss removes real cwt at Night | `crop-quality.ts:1005`, `:153-164` | source-verified | Effective | PASS |
| Loading labour bound to work order | `configure_root_store`/handlers + scheduler | source-verified | Executed | PASS |
| Rejected op rolls back | handler rejection paths | source-verified | Recoverable | PASS |

**Gates:** all PASS.

**Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
