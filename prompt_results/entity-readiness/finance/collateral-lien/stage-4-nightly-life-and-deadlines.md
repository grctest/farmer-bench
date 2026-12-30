# Stage 4 — Nightly life and deadlines

## Scope

Verify the instrument's nightly/annual lifecycle (accrual, notice and payment days) runs in `src/farmbench/engine/finance/`, with a specific deadline and a non-destructive missed-deadline path.

## Complete trace

| Layer | Implementation | Evidence |
|---|---|---|
| Scheduler caller | `createFinanceSystem` (`finance-system.ts:128`) returns immediately unless `clock.phase === 'night'`; on Night it runs `interestAccrualNight` (`lending-night.ts:103`) then `covenantsNight` (`:196`) last, so covenant checks see the completed Night. | `source-verified` |
| Nightly accrual | `interestAccrualNight` computes `operatingLineRateBps` (`lending-night.ts:72`) and calls `accrueInterest`, `accrueTermLoanInterest`, `accrueEmergencyMicroInterest`; a negative-cash Night draw uses `lenderLineLimitCents + pledgedCollateralHeadroomCents`. | `source-verified` |
| Deadlines | `OPERATING_LINE_DUE_DAY = 275` (`lender.ts:54`), `REVIEW_WINDOW_OPEN_DAY = 1`, `REVIEW_WINDOW_CLOSE_DAY = 30` (`:48`, `:51`), `COVENANT_CHECK_DAY = 306` (`:108`), `CURE_WINDOW_DAYS = 7` (`:111`), and the resulting cure-by day `306 + 7 = 313` posted under `LENDER_CURE_BY_PREFIX` (`lender.ts:1308`). | `source-verified` |
| Covenant check | `covenantsNight` (`lending-night.ts:196`) calls `checkLenderCovenants` (`lender.ts:1177`) only when the farm has lender exposure (`debtCents > 0` or a filed `lender_doc:` marker). `checkLenderCovenants` evaluates `covenantResults(covenantInputsFromState(...))`; at day 306 with breaches it posts the waiver fee (`WAIVER_REQUEST_FEE_CENTS × breach count`), a rate step-up, the cure-by marker and a `COVENANT_WAIVER` notice; once `day > cureByDay` it posts `COVENANT_DEFAULT` and `recordLoanDefaultConsequences`. | `source-verified` |
| Rollover | `rolloverOperatingLine` (`lender.ts:1381`) runs on day 275. A missing/out-of-window package or an open breach freezes the line at `min(operatingLineCents, debtCents)` with `OPERATING_LINE_FROZEN`; a clean rollover restores it. | `source-verified` |
| Missed-deadline path | No crash and no mint: the line freezes at current debt; the covenant path charges a capped waiver fee and defaults only after the cure window passes; a clean subsequent check clears the default/spread state (`lender.ts:1214-1225`). | `source-verified` |
| Observation | Deadlines appear in `namedDeadlines` (`observe-alerts.ts:1298-1314`) and `upcomingNamedDeadlines` (`finance.ts:257`) with enabling tools. | `source-verified` |

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Night caller exists and is phase-gated | Pass | `source-verified` |
| Annual covenant deadline fixed at day 306 | Pass | `source-verified` |
| Cure window 7 days → day 313 | Pass | `source-verified` |
| Operating-line due day 275 and review window 1–30 | Pass | `source-verified` |
| Missed deadline is non-destructive | Pass — freeze / fee / default, no harness throw | `source-verified` |
| A clean next check clears breach state | Pass | `source-verified` |
| Cure deadline is visible to the agent | **Partial — LIEN-08** (persisted marker + notice, absent from status/upcoming deadlines) | `source-verified` |
| Covenant check runs when only a pledge exists (no debt, no package) | Intentional skip (`LEND-20`); no breach pricing without exposure | `source-verified` |

## Notes

The interest rate is bounded inside `CALIBRATED_LENDERS.commercialOperating` min/max in `operatingLineRateBps`; it is not a caller input. `checkLenderCovenants` is idempotent within a year for already-waived breaches (`unpriced` filter) and only re-charges after the year marker resets.

