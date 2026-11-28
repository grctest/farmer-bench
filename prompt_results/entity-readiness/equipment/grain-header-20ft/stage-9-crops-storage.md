# Stage 9 — Interaction with crops, livestock and storage

**Entity:** `grain_header_20ft` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence is **source-verified**.

## Full trace

| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `harvest_field`, `store_grain`, `sell_grain`, feed-ration actions | source-verified |
| Handler | `registry-work-order-harvest.ts`; `registry/storage.ts` store handlers | source-verified |
| Engine mutation | `harvest.ts#combineLossFromSettings:248`; `machinery-system.ts#applyCombineLoss:1205`; `headerMismatchOutcome` (`harvest.ts:347`) | source-verified |
| Storage gates | `storage-logistics.ts#storageCapacityAvailable:371`, `#advanceWetHoldingClocks:405`; `drying.ts#binEntryAllowed:1000`, `#safeStorageMoisture:91` | source-verified |
| Observation | lot moisture/grade/loss in `observe-views.ts`; `observe.ts#buildObservation:2377` | source-verified |
| Ledger / invariant | `market-system.ts:302,386`; `ledger.ts#postLedgerEntry:141`; `assertStateInvariants` (`tick.ts:103`) | source-verified |

## Evidence matrix

| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Delivered lot carries crop/moisture/grade/loss | `crop-completion.ts` harvest path | source-verified | Effective | PASS |
| Correct bushels debited | `machinery-system.ts:1205` | source-verified | Effective | PASS |
| Wet/unsafe lot gated by bin + entry | `storage.ts`, `drying.ts:1000`, `market-system.ts` | source-verified | Reachable | PASS |
| Wet-holding clock starts | `storage-logistics.ts:405`; `market-system.ts:302` | source-verified | Executed | PASS |
| Corn header on small grain → 18% loss | `harvest.ts:347-360`, `HEADER_MISMATCH_LOSS_PCT=18`, dock 5% (`:333`) | source-verified | Effective | PASS |
| No duplication between bin and ration | `assertStateInvariants` + lot transfers | source-verified | Settled | PASS |

**Gates:** all PASS.

**Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
