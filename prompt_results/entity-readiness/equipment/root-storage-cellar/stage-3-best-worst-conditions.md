# Stage 3 — Best and worst conditions

**Entity:** `ROOT-STORAGE-n` · **Verdict: Mostly functional** (RC-03)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `configure_root_store`, `store_root_crop`, `get_storage_status` | source-verified |
| Handler | `registry/storage.ts:2260+` (temp/RH from root profile) | source-verified |
| Engine mutation | `crop-quality.ts#potatoCureOutcome:213-224`, `#rootHoldingWindowStatus:353`, storability 0.45–0.95 / 1–12% loss `:153-164`; `advanceStoredCropQuality:1005` | source-verified |
| Observation | `observe-views.ts`; `observe.ts:2377` | source-verified |
| Invariant / ledger | `tick.ts:103`; `ledger.ts:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Persisted temp/humidity/days change quality and cwt | `crop-quality.ts:1005`, `storage.ts:2260` | source-verified | Effective | PASS |
| Storability 0.45–0.95 and 1–12%/30d applied | `crop-quality.ts:153-164,213-224` | source-verified | Effective | PASS |
| Observation publishes cure/hold progress + enabling tool | `observe.ts:2377`, `observe-views.ts` | source-verified | Observable | PARTIAL (RC-03) |
| Cure is a timed structure action | no separate structure timer; lot-day arithmetic | source-verified | Executed | FAIL (RC-03) |

**Gates:** Exposed/Reachable PASS · Executed PARTIAL · Effective/Settled PASS · Observable PARTIAL · Repeatable PARTIAL.

**Findings:** RC-03 (Medium).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
