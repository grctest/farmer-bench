# Stage 9 — Interaction with crops, livestock and storage

**Entity:** `grain_dryer` / `DryerState` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `manage_storage action=dry_batch`, `store_grain`, `sell_grain` | source-verified |
| Handler | `registry/storage.ts:1375`; `market-channels.ts` | source-verified |
| Engine mutation | `drying.ts#estimateDrying:132`, `#heatDamageShare:1053` + heat stamp, `#mycotoxinRiskIndex:751`; `crop-quality.ts#advanceStoredCropQuality:1005`, `#grainGradeAfterStorageDays:1863` | source-verified |
| Ledger / invariant | `ledger.ts:141`; `tick.ts:103` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Dried lot moisture persisted from estimate | `storage.ts:1375`; `drying.ts:132` | source-verified | Effective | PASS |
| Stored grade from moisture + days | `crop-quality.ts:1005,1863` | source-verified | Effective | PASS |
| Mycotoxin ≥50 → sample grade after drying | `drying.ts:751,824` | source-verified | Effective | PASS |
| Dry-matter conserved apart from shrink | `drying.ts` batch math | source-verified | Settled | PASS |
| Heat damage above ceiling persists to sale price | `drying.ts:1053`; heat stamp | source-verified | Effective | PASS (threshold GD-01) |
| No double feed/sale of same bushels | `assertStateInvariants` | source-verified | Settled | PASS |

**Gates:** all PASS.

**Findings:** none unique (GD-01 threshold carries).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
