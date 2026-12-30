# 04 — Worst time to engage and window consequences

Verdict: **Partially functional**. The penalties and refusals are real: incomplete package = 80% limit + 1 pt; breach = 25,000¢ per breach waiver + 1 pt; rollover is refused on an incomplete package or open breach; no caller can backdate a filing. Two defects weaken the covenant path: the `no_new_debt` input marker is cleared when waived (so its breach is treated as cured the next night and never reaches the 7-day default), and the `no_collateral_sale_without_consent` covenant has no live writer at all.

## Evidence matrix

| Check | Symbol / source | Result | Evidence |
|---|---|---|---|
| Incomplete package limit haircut | `lender.ts#INCOMPLETE_PACKAGE_LIMIT_PCT` = 0.8, `operatingLineLimit` | applied | source-verified |
| Incomplete package spread | `INCOMPLETE_PACKAGE_SPREAD_PTS` = 1 | applied; consumed in `operatingLineRateBps` | source-verified |
| Filing outside window | `file_lender_package` passes `{complete:false}` to `operatingLineLimit` when `!inReviewWindow` | complete docs still priced as incomplete | source-verified |
| Breach waiver fee | `WAIVER_REQUEST_FEE_CENTS = 25_000`, `covenantRemedy(breachCount)` = `25_000 * breachCount` | fee charged via `postLedgerEntry` | source-verified |
| Breach step-up | `BREACH_RATE_STEP_UP_PTS = 1`, written to `funds.lender_spread_step_up_pts` | +1 pt, consumed nightly | source-verified |
| Cure window | `CURE_WINDOW_DAYS = 7`, `cureByDay = COVENANT_CHECK_DAY + 7 = 313` | default only when `clock.day > 313` | source-verified |
| **Mismatch with prompt/doc text** | prompt stage 4 says "cured by day 306"; docs say 7-day cure window | actual cure-by day is 313 (306 + 7) | source-verified |
| Rollover refusal | `lender.ts#operatingLineRollover` / `rolloverOperatingLine` | refused for `!packageStatus.complete` (`PACKAGE_INCOMPLETE`) and `openBreaches > 0` (`COVENANT_BREACH`) | source-verified |
| Filing day enforcement | `rolloverOperatingLine` requires `lender_filed_day` to satisfy `lenderReviewWindowOpen` | cold filing after day 30 (before 275) does not roll over | source-verified |
| No backdating | `file_lender_package` ignores day args and writes `state.clock.day` | yes | source-verified |
| `no_new_debt` breach persistence | `checkLenderCovenants` removes `new_debt_without_consent:<year>` from the waived markers | next night `covenantInputsFromState` sees the marker cleared → 0 breaches → step-up reset to 0 and breach markers cleared | source-verified |
| `no_collateral_sale_without_consent` writer | `COVENANT_COLLATERAL_SALE_MARKER` written only by `withCovenantMarker` callers; grep shows no caller writes it | covenant is always false | source-verified |

## Trace

- **Day 275.** `covenantsNight` calls `checkLenderCovenants` (records year breach markers for the day-275 rollover read) then `rolloverOperatingLine`.
  - If package incomplete (or not filed in an open window), or if `openCovenantBreaches > 0`, `rolloverOperatingLine` sets `finance.operatingLineCents = min(current line, debtCents)`, records `line_frozen:<year>`, stores `operating_line_pre_freeze:<year>`, and adds a `NOTICE-LINE-FROZEN` notice with reason `PACKAGE_INCOMPLETE` or `COVENANT_BREACH`.
  - A clean later rollover restores `operating_line_pre_freeze:<year>` and emits `NOTICE-LINE-RESTORED`.
- **Day 306 onward.** `checkLenderCovenants` evaluates all seven covenants, charges `WAIVER_REQUEST_FEE_CENTS * breachCount` to `professional_fees`/`cash`, writes `lender_cure_by:<year>:313` + year breach markers + waiver markers, adds 1 pt to `lender_spread_step_up_pts`, and emits `NOTICE-COVENANT-WAIVER`.
- **After day 313 uncured.** Records `covenant_default:<year>`, calls `recordLoanDefaultConsequences` (rating step down and −25/−30 lender reputation), emits `NOTICE-COVENANT-DEFAULT`.
- **Cured / no breaches.** Clears breach markers, clears `new_debt_without_consent` and `collateral_sold_without_consent`, resets `lender_spread_step_up_pts` to 0.

## Consequences observed in source

1. **Incomplete package** (year 0 is *always* incomplete): persisted limit = 80% of the tier cap (empty base), spread +1 pt, rollover blocked at day 275, line frozen to 0 if no debt.
2. **Open breach at day 275** blocks rollover even if the package is complete.
3. **Breach at day 306**: fee + step-up; rollover was blocked at 275 if the breach existed then.
4. **Default** after 313 if the state-derived breaches remain.
5. **`no_new_debt` flaw** (Medium): because the only live marker-based covenant's input marker is dropped when waived, a farm whose only breach is `no_new_debt` sees the breach cleared (and the +1 pt step-up reset) on the next night, so the cure window and default never bind it.
6. **`no_collateral_sale_without_consent` flaw** (Medium): even though the seven-covenant set publishes it, no code writes its marker, so it can never be breached. (The sale is hard-blocked by `lienSaleGuard`, so the covenant is redundant, not a bypass.)
