# Stage 6 — Remedy probe

A breach must debit cash/fees, not only emit a notice.

## Intent (docs)

`lat.md/finance.md#...`: "remedied through a named path rather than an opaque failure".

## Source-verified

- `src/farmbench/engine/lender.ts#checkLenderCovenants:826-878`: on first breach per year it calls `covenantRemedy(breaches.length)`, posts a balanced `postLedgerEntry` (`:828-844`, `professional_fees` debit / `cash` credit), resets `finance.cashCents` from `accountBalanceCents(ledger,'cash')` (`:848-851`), adds `COVENANT_WAIVER_PREFIX`, `LENDER_CURE_BY_PREFIX`, breach markers and a `lender_spread_step_up_pts` fund, and emits a `COVENANT_WAIVER` notice. **[source-verified]**
- Waiver key is `${COVENANT_WAIVER_PREFIX}${clock.yearIndex}` (`:823`), so only one fee can post per year; a later genuine breach gets no new debit. **[source-verified]**
- `covenantRemedy:417` sets `cureByDay = COVENANT_CHECK_DAY`, the same day checking begins, so the cure window is zero days. **[source-verified]**

## Verdict

**Works (cash moves) but the remedy is under-specified.** The fee is real and immediate; cure-by equals check day and the once-per-year key prevents re-pricing (F5).
