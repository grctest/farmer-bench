# Stage 11 — Failure modes and recovery

**Entity:** `ROOT-STORAGE-n` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `build_root_storage`, `store_root_crop`, `configure_root_store`, `repair_structure`, `sell_structure` | source-verified |
| Rejection codes | duplicate build (`storage-logistics.ts:138-144`), overfill (`storage.ts:372`), interrupted cure (`crop-quality.ts:213`), frost/heat (weather + `:1005`), failed store (`infrastructure-assets.ts:700`), unit mismatch (`rootQuantityCwt:79`), double-sale guard | source-verified |
| Recovery | re-outline, re-cure, protect, repair, re-list | source-verified |
| Invariant / ledger | `tick.ts:103`; `ledger.ts:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Each failure has a specific non-destructive code | cited gates | source-verified | Observable | PASS |
| Root weight conserved across tick | `assertStateInvariants` | source-verified | Settled | PASS |
| Failed cellar not storing at healthy rates | crop-quality path (spoilage-step scope gap RC-04) | source-verified | Effective | PARTIAL |
| Double sale prevented | sale guard + invariant | source-verified | Settled | PASS |
| Rejected op leaves cash/condition/inventory unchanged | handler rejection paths | source-verified | Recoverable | PASS |

**Gates:** Exposed/Reachable/Executed PASS · Effective PARTIAL (RC-04) · Observable/Settled/Repeatable PASS.

**Findings:** RC-04 (carries).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
