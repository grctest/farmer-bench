# Stage 8 - Cancellation, penalties and failure modes

**Stage question (section 3.8):** verify cancelling a pending consultation is non-destructive, expired or failed replies have a defined fee/refund outcome and rejection codes (insufficient cash, wrong phase, duplicate ID) are specific and recoverable. Check no path posts the fee while dropping the advice, and that guards leave cash and NAV intact.

**Fixed context:** seed `contractors-union-representative`; ruleset `realism_v1`; opening `buildStartingState(loadCatalogBundle())`; horizon 365 days. Source-only; runtime **not re-probed**.

## Evidence matrix

| Gate | Check | Evidence | Class |
|---|---|---|---|
| Reachable | Pre-arrival cancel | `cancelConsultation` removes the record, credits `professional_fees`, debits `cash` by the fee, returns `data.costCents = fee` (`consultation.ts` :1529-1564, :1640-1644) | source-verified |
| Reachable | Arrived-but-unresolved cancel | Forfeits: `losses` debit / `professional_fees` credit, cash unchanged, record removed, notice says "fee ... forfeited" (:1541-1543, :1565-1576, :1593-1602) | source-verified |
| Reachable | Resolved cancel | `PRECONDITION_FAILED`, state unchanged (:1538-1540) | source-verified |
| Reachable | Unknown id | `NOT_FOUND`, state unchanged (:1534-1537) | source-verified |
| Reachable | Wrong phase | Dispatcher `PHASE_NOT_ALLOWED` for Night (`dispatcher.ts` :1242-1262) | source-verified |
| Reachable | Insufficient cash | `INSUFFICIENT_FUNDS`, no posting (`consultation.ts` :475-477) | source-verified |
| Reachable | Duplicate id/key | `DUPLICATE_CONSULT` with existing id (brief dedupe) or `{requestKey, specialistId}` (:417-448) | source-verified |
| Reachable | Cap | `RECORD_CAP_EXCEEDED` before posting (:451-462, :499-502) | source-verified |
| Reachable | Horizon | Day-365 request: `VALIDATION_ERROR` with field/reason (:478-494) | source-verified |
| Reachable | Brief too short | `VALIDATION_ERROR` with no field/reason (`:412-415`) | source-verified |
| Observable | Codes registered | `DUPLICATE_CONSULT`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `PRECONDITION_FAILED`, `NOT_FOUND`, `ADVICE_EXPIRED`, `BELOW_ACTION_THRESHOLD` are all in `src/farmbench/tools/tool-codes.ts` | source-verified |
| Settled | Guards leave cash/NAV intact | Every rejection above returns the input `state`; the dispatcher commits only the returned state (`dispatcher.ts` :1608-1641) | source-verified |
| Settled | Fee never dropped without advice | On a normal run the record and the fee are committed together; the only fee-without-readable-advice paths are the day-364 horizon trap (UR-06) and a post-arrival voluntary forfeiture, which is disclosed | source-verified arithmetic |

## Complete trace

- **Public tool:** `manage_consultation action=cancel` (`registry/consultation.ts` :295-315); `consult_union_rep` has no cancel action (brief only).
- **Dispatcher:** `invokeToolCore` (`dispatcher.ts` :1084); schema (:1361-1381).
- **Handler:** `cancelConsultation` (`consultation.ts` :1529-1645).
- **Engine mutation:** consultations list, ledger, cash, notices (:1579-1604).
- **Night caller:** none.
- **Persisted state/invariants:** `assertConsultationState` (`invariants-extra.ts` :1565); cash/ledger parity (`invariants.ts` :247).
- **Observation/alert:** `NOTICE-CONSULT-CANCEL-<id>` and `CONSULTATION_CANCELLED` (:1593-1602).
- **Ledger/NAV:** refund or forfeiture posting; NAV via cash.
- **Symbols:** `cancelConsultation`, `postLedgerEntry`, `accountBalanceCents`, `requestConsultation`.

## Reality vs intent

Cancellation is non-destructive before arrival (full fee reversal, record removed) and honestly destructive after arrival (fee forfeited, record removed, notice states it). All guards return the input state and all codes are registered, so a rejection cannot corrupt cash or NAV. Two frictions remain: the brief-too-short rejection carries no field or reason, and the `consult_union_rep` error branch discards the underlying `requestConsultation` data (existing duplicate id, field, reason), leaving only `{specialistId, topic:'labour'}` (`registry/consultation.ts` :405-409).

## Findings

- **UR-09 (Low)** - includes the dropped error detail on the direct union tool.

## Stage verdict

**Pass.** Pending cancellation, post-arrival forfeiture, duplicates, caps and phase guards are all defined and non-corrupting.
