# Stage 11 — History durability and invariants (field history)

**Verdict: Partially functional** [source-verified]. Runtime not re-probed. The bounded series, per-zone dedup/order/cap and once-per-crop-year write guard are live; the missing cross-consistency assertion is FH-B. A history that changes only a report would be a finding — here the history is consumed by settlement, so it is real state.

## Gate classification

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | State seams on `FieldState`; invariant sweep runs at phase boundaries. |
| Reachable | Pass | Writers reachable from harvest/plant completions; sweep invoked by `assertStateInvariants`. |
| Executed | Pass | `assertHistoryAndGradedLots` called from `invariants.ts:144`. |
| Effective | Pass (with FH-B caveat) | Cap/order/uniqueness enforced; cross-view equality not enforced. |
| Observable/recoverable | Pass | Out-of-band bad series throws a typed `TypeError` naming the field/zone id. |
| Settled/durable | Pass | `fieldHistory`/`zoneHistories` persisted in state; fifth season drops oldest. |
| Repeatable/economical | Pass (technical) | Same sweep each phase/year; economics not probed. |

## Evidence matrix

| Claim | Source symbol | Class | Notes |
|---|---|---|---|
| One entry per harvest, no duplication | `field-history.ts#withFieldHistory:24-46`, `#withFieldHistoryOncePerCropYear:92-99`, `#hasHistoryRecordForCropYear:54-64`; `crop-zone-commit.ts#appendZoneHistory:1489-1506` | source-verified | Key `(cropId, yearIndex)` |
| `mergeFieldZoneHistoriesToField` keeps views consistent at write | `field-history.ts:347-367`, `:617-621`, `:434` | source-verified | Refreshed whenever zone series written by `withFieldZoneHistories` / `withFieldAndZoneHistory` |
| Invariant rejects out-of-order/duplicate history | `invariants-extra.ts#assertHistoryAndGradedLots:2318-2376` | source-verified | Field: cap 4, ascending unique years, non-negative yield; zone: cap 4, ascending, unique `(cropId, yearIndex)` |
| Sweep is live | `invariants.ts:144` calls `assertHistoryAndGradedLots` inside `assertStateInvariants` | source-verified | Phase-boundary sweep |
| Cross-view equality missing | `invariants-extra.ts` (no `mergeFieldZoneHistoriesToField` call) | source-verified | **FH-B** |
| History is consumed by settlement, not report-only | `agronomy.ts:2038-2046`; `registry-work-order-planting.ts:1537/2112`; `scoring.ts` quality factors | source-verified | Real yield/quality consequence |

## Complete trace

- **Public tool/action & schema:** no dedicated "history" tool; durability is enforced by the state invariant sweep, observable via `get_field_status`/`get_zone_detail`.
- **Registration & availability predicate:** `assertStateInvariants` runs at each phase boundary (engine lifecycle), not a tool.
- **Handler:** `assertHistoryAndGradedLots` loops `state.fields`, validates both series; typed `TypeError` on violation.
- **Engine mutation:** none (validator); writers mutate `fieldHistory`/`zoneHistories`.
- **Scheduler/Night caller:** phase-boundary invariant sweep; year rollover retains the bounded arrays.
- **Persisted state & invariants:** `FieldState.fieldHistory`/`zoneHistories`; invariants above; FH-B gap.
- **Observation/alert:** violation surfaces as a thrown `TypeError` with field/zone id — a guard failure, not a silent truncation.
- **Ledger/NAV settlement:** history affects stand quality and NAV soil/quality components; no direct ledger row.
- **Exact source symbols:** `invariants-extra.ts#assertHistoryAndGradedLots`, `invariants.ts#assertStateInvariants`, `field-history.ts#withFieldHistoryOncePerCropYear`, `#withFieldZoneHistories`, `#mergeFieldZoneHistoriesToField`.
