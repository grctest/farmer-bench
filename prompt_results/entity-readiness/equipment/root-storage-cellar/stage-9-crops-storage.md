# Stage 9 — Interaction with crops, livestock and storage

**Entity:** `ROOT-STORAGE-n` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `store_root_crop`, `sell_grain`, cull-to-feed diversion | source-verified |
| Handler | `registry/storage.ts` root handlers; `market-channels.ts` | source-verified |
| Engine mutation | `crop-quality.ts#advanceStoredCropQuality:1005`, `#grainGradeAfterStorageDays:1863`; `potatoCureOutcome:213` | source-verified |
| Grain exclusion | `registry/storage.ts` root scope + `storageOverflowBu:546` | source-verified |
| Ledger / invariant | `market-system.ts`; `ledger.ts:141`; `tick.ts:103` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Cured/frosted/over-held lot earns less at sale | `crop-quality.ts:1863`; `market-system.ts:129` | source-verified | Effective | PASS |
| Culled/spoiled roots diverted to feed without duplication | lot transfers + `assertStateInvariants` | source-verified | Settled | PASS |
| Store cannot report lot as sold and in inventory | invariant | source-verified | Settled | PASS |
| Root lot cannot enter a grain bin to bypass decay | crop scope gates in `storage.ts` | source-verified | Reachable | PASS |

**Gates:** all PASS.

**Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
