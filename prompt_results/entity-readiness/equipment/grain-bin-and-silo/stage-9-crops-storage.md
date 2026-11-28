# Stage 9 — Interaction with crops, livestock and storage

**Entity:** `grain_bin_hopper` / `grain_bin` / `silo` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `store_grain`, `sell_grain`, feed-ration diversion | source-verified |
| Handler | `registry/storage.ts`; `market-channels.ts` sale handlers | source-verified |
| Engine mutation | `crop-quality.ts#advanceStoredCropQuality:1005`, `#grainGradeAfterStorageDays:1863`; `drying.ts#mycotoxinRiskIndex:751` | source-verified |
| Safety gates | `drying.ts#binEntryAllowed:1000` (O2 <19.5, crusted, harness, observer) | source-verified |
| Ledger / invariant | `market-system.ts:129`; `ledger.ts:141`; `tick.ts:103` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Days in store degrade persisted grade | `crop-quality.ts:1005,1863`; `market-system.ts:129` | source-verified | Effective | PASS |
| Mycotoxin ≥50 pushes sample grade | `drying.ts:751,824`; `bin-entry.ts:149` | source-verified | Effective | PASS |
| Mixing damage apportioned by share | `storage-logistics.ts:776` | source-verified | Effective | PASS |
| Feed diversion cannot duplicate bushels | `assertStateInvariants` + lot transfers | source-verified | Settled | PASS |
| Entry refused below O2/crust/harness/observer with code | `drying.ts:1000-1014` | source-verified | Observable | PASS |

**Gates:** all PASS.

**Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
