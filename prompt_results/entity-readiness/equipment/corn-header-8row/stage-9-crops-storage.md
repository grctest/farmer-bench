# Stage 9 — Interaction with crops, livestock and storage

**Entity:** `corn_header_8row` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `harvest_field`, `store_grain`, `sell_grain` | source-verified |
| Handler | `registry-work-order-harvest.ts`; `registry/storage.ts` | source-verified |
| Engine mutation | `harvest.ts#combineLossFromSettings:248`, `#headerMismatchOutcome:347` (18% / 5% dock); `machinery-system.ts#applyCombineLoss:1205` | source-verified |
| Storage gates | `storage-logistics.ts#storageCapacityAvailable:371`, `#advanceWetHoldingClocks:405`; `drying.ts#binEntryAllowed:1000` | source-verified |
| Observation / ledger / invariant | `observe-views.ts`; `market-system.ts:302,386`; `ledger.ts:141`; `tick.ts:103` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Lot carries crop/moisture/grade/loss | `crop-completion.ts` | source-verified | Effective | PASS |
| Soybeans via this header → 18% loss once, stamped | `harvest.ts:347-360`, `HEADER_MISMATCH_LOSS_PCT=18` | source-verified | Effective | PASS |
| Relabelling as corn cannot recover loss | mismatch stamp on effect data + invariant | source-verified | Effective | PASS |
| Bin/moisture/entry gates live | `storage.ts`, `drying.ts:1000`, `market-system.ts` | source-verified | Reachable | PASS |
| No duplication bin vs ration | `assertStateInvariants` | source-verified | Settled | PASS |

**Gates:** all PASS.

**Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
