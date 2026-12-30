# 08 — Cancellation, penalties and failure modes

## Scope

Verify pending cancellation is non-destructive, an expired/failed reply has a
defined fee/refund outcome, rejection codes are specific and recoverable, and
no guard failure leaves the fee posted with the advice silently dropped or
mints cash.

## Evidence matrix

| Scenario | Handler | Outcome | Check | Evidence |
|---|---|---|---|---|
| Cancel pending before arrival | `cancelConsultation` | reverse posting (`professional_fees` credit / `cash` debit); record removed; `CONSULTATION_CANCELLED` notice; `refundCents = 20000` | pass | source-verified |
| Cancel at/after arrival (already resolved) | `cancelConsultation` | `PRECONDITION_FAILED`, state unchanged | pass | source-verified |
| Cancel at/after arrival before Night resolve | `cancelConsultation` (`now >= arrival`, `suggestion === undefined`) | fee forfeited to `losses`, record removed, no refund | pass (documented) | source-verified |
| Cancel unknown id | `NOT_FOUND` | state unchanged | pass | source-verified |
| Unknown specialist | `UNKNOWN_SPECIALIST` | state unchanged | pass | source-verified |
| Out-of-scope/unknown topic | `VALIDATION_ERROR` with `field:'topic'`, `reason`, `specialistId`, `topic` | state unchanged | pass | source-verified |
| Short/overlong brief | `VALIDATION_ERROR` with length data | state unchanged | pass | source-verified |
| Insufficient cash | `INSUFFICIENT_FUNDS` | state unchanged; **no enablingTool/requiredCents** | partial (ACC-09) | source-verified |
| Duplicate request key/brief | `DUPLICATE_CONSULT` with `id`, `specialistId`, `topic` | state unchanged | pass | source-verified |
| Annual/per-specialist cap | `RECORD_CAP_EXCEEDED` | state unchanged | pass | source-verified |
| Year-crossing arrival | `VALIDATION_ERROR` (`field:'arrivalYearIndex'`) | state unchanged | pass | source-verified |
| Expired reply | `consultationAlerts` `replyState:'expired'`; no refund (fee already consumed); `apply_*` returns `ADVICE_EXPIRED` | defined | pass | source-verified |
| Closed-ledger same-tick request | `postLedgerEntry` throws `TypeError` → `HARNESS_ERROR` | not a domain rejection | **fail** (ACC-11) | source-verified |
| Double refund | second cancel → `NOT_FOUND` after record removed | cannot refund twice | pass | source-verified |
| Fee posted + advice never materialises | arrival guard prevents year-crossing; pending never pruned; Night always resolves | no silent drop | pass | source-verified |

## Detail

`cancelConsultation` looks up by id; if `suggestion !== undefined` it refuses
(`PRECONDITION_FAILED`). Otherwise it computes
`arrived = now >= arrivalAbsolute`:

- `!arrived` → full reversal posting (credit `professional_fees`, debit
  `cash`), record removed, notice saying refund x¢;
- `arrived` (due but not yet resolved) → forfeiture posting (debit `losses`,
  credit `professional_fees`), record removed, no cash.

Both paths update `finance.cashCents` from the ledger balance and emit a
notice. The reverse path restores cash and NAV; the forfeiture path does not.
For an accountant the cancellation also performs no reputation reversal,
because the accountant never had a booking reputation hit.

Recovery information is reasonable for most codes: `DUPLICATE_CONSULT` returns
the existing id, the cap and validation paths return structured fields.
`INSUFFICIENT_FUNDS` is the exception: the handler's data is discarded down to
`{ specialistId }`, and no `enablingTool` (expected `borrow_operating_line`)
is given. `cancel` after arrival surfaces `PRECONDITION_FAILED` with the id
(tests confirm the state is untouched).

The one failure mode that is not clean is the closed-ledger same-tick path
(ACC-11): `close_period` sets `closedAtTick` to the current tick, and
`postLedgerEntry` throws a `TypeError`; `classifyToolError` maps unexpected
`TypeError` to `HARNESS_ERROR`, which the harness records as a fault rather
than a domain rejection. This is shared with other ledger-posting tools, but
the accountant booking path does not pre-check the watermark.

## Status

**Partially functional** (source-verified).

- Refund/forfeit/duplicate/cap paths are safe and specific.
- Recovery data for insufficient funds and the closed-ledger fault are gaps.

## Findings

- ACC-09 (Low), ACC-11 (Low).
