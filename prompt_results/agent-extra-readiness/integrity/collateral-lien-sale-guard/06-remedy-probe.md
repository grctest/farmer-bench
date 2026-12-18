# Stage 6: Remedy probe

**Agent goal:** breach a covenant and observe what the lender actually does: does `covenantRemedy` debit cash/fees, step the rate, or only emit a notice?

## The remedy family

All in `src/farmbench/engine/lender.ts` unless noted:

| Symbol | Line | Role |
| --- | --- | --- |
| `WAIVER_REQUEST_FEE_CENTS` | 64 | 25,000 cents per breach. |
| `BREACH_RATE_STEP_UP_PTS` | 67 | 1 point. |
| `CURE_WINDOW_DAYS` | 108 | 7. |
| `covenantRemedy(breachCount)` | 546-564 | Returns `breached`, `waiverFeeCents = 25,000 × count`, `rateStepUpPts = 1`, `cureByDay = 306 + 7`. |
| `checkLenderCovenants` charge branch | 1129-1214 | Posts the waiver fee, records waiver/cure/breach markers and adds the step-up. |
| Default branch | 1215-1255 | Records `covenant_default:<year>`, a notice, and calls `recordLoanDefaultConsequences`. |
| `recordLoanDefaultConsequences` | `credit.ts` 667-677 | Applies a `defaulted_loan` rating event and a lender reputation hit. No cash. |

## What works

- **The waiver fee moves cash.** On the first charge night the handler calls `postLedgerEntry` with debit `professional_fees` / credit `cash` for `remedy.waiverFeeCents` (1157-1173) and then recomputes `finance.cashCents` from the ledger (1174-1180). `professional_fees` is a real expense account (ledger.ts 117). This is a real balanced posting, not a notice.
- **The rate step-up is applied.** The charge adds `BREACH_RATE_STEP_UP_PTS` to `programsState.funds['lender_spread_step_up_pts']` (1194-1199); `interestAccrualNight` reads that key and adds it to the operating-line spread (lending-night.ts 71-85). The effect appears from the next Night because interest accrues before covenants in the same tick (finance-system.ts 182 vs 192).
- **Cure and default are recorded.** A `LENDER_CURE_BY_PREFIX` marker is written (1191), and after the cure day an uncured breach writes a default marker and a `COVENANT_DEFAULT` notice (1215-1250).

## Gaps

- **H4: a second charge event writes a duplicate cure marker and crashes the invariant.** `covenantRemedy` always returns cure day 313, so a later new breach (after the year waiver exists) appends the exact same string `lender_cure_by:<year>:313` a second time (1191). `assertProgramsState` rejects duplicate application strings (`invariants-extra.ts` 1976-1988), and the Night tick validates invariants (`tick.ts` 116-118). Sequence: day 306 breach A charged; day 320 new breach B charged; duplicate marker; harness throws. The scenario requires a second charge event, which is realistic because the YAER waiver (`covenant_waiver:<year>`) suppresses only already-waived covenants (`unpriced`, 1131-1140).
- **M5: the cure window is fixed, not relative to the charge.** A breach first charged after day 313 is already past its "cure by" day; the notice claims a cure deadline that has already passed and the next Night defaults.
- **M7: the default is mostly advisory.** `covenant_default:<year>` is only read by `checkLenderCovenants` itself (to avoid re-defaulting and to clear on recovery); `get_lender_status.enforcementActive` reads live breach results or `defaultedLoanId`, not the covenant default marker (finance.ts 1764-1767). The operating line is not frozen or called, and no cash posts. The real consequences are one rating band down and a reputation hit, which raise later rates through `creditRateBps`/`lenderStandingTermFactor`.
- **L7: the waiver fee has no cash check.** Unlike obligation settlement that uses `payOrAccrue` (`lat.md/finance.md` line 93), the fee posts directly and can push cash below zero, feeding `negativeCashDays` and the overdraft/payment-failure gates in the same Night (lending-night.ts 169-191).

## Verdict

The waiver-fee remedy genuinely changes cash and the rate step-up genuinely changes interest, so the core lens passes for the waiver path. The default path is notice-plus-rating rather than a line default, and the fixed cure day plus duplicate marker make the late-season remedy fragile. Findings: H4, M5, M7, L7.
