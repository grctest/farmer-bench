# Stage 4 - Worst time to engage and window consequences

Verdict: **Partially functional.** The incomplete-package and breach consequences are real, but the breach lifecycle has permanent side effects and the cure date differs from the prompt description.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Incomplete package = 80% limit | `lender.ts#INCOMPLETE_PACKAGE_LIMIT_PCT:51`, `#operatingLineLimit:393-400` | source-verified |
| Incomplete package = +1 pt spread | `lender.ts#INCOMPLETE_PACKAGE_SPREAD_PTS:54`, `:396-398`; applied in `lending-night.ts:79-86` | source-verified |
| Filing outside the window is priced as incomplete | `finance-credit.ts:692-699` | source-verified |
| Breach waiver fee 25,000c per breach | `lender.ts#WAIVER_REQUEST_FEE_CENTS:57`, `#covenantRemedy:541-559` | source-verified |
| Breach step-up +1 pt, applied once per priced breach | `lender.ts:1097-1107` (`unpriced`), `:1149-1153` | source-verified |
| Cure deadline is check day + 7 (day 313), not day 306 | `lender.ts#CURE_WINDOW_DAYS:100`, `#covenantRemedy:557` | source-verified |
| Uncured breach defaults the line | `lender.ts:1169-1210` when `clock.day > cureByDay` | source-verified |
| Rollover refused on incomplete package or open breach | `lender.ts#operatingLineRollover:978-1008`; called at day 275 in `#rolloverOperatingLine:1223-1258` | source-verified |
| No caller can backdate a filing | `file_lender_package` stamps `state.clock.yearIndex`/`day` (`finance-credit.ts:665-679`, `:709`); no day argument | source-verified |
| Prior-year docs do not satisfy this year | `lender.ts#lenderFiledDocuments:596-630` filters by year | source-verified |
| Markers persist across years | `credit.ts#withCovenantMarker`; see LENDER-01 | source-verified |

## Trace

Day 306+ Night -> `checkLenderCovenants` -> `covenantResults` -> breach markers + waiver fee + step-up + cure-by marker -> later Night after cure day -> `recordLoanDefaultConsequences` -> rating/reputation. Day 275 -> `rolloverOperatingLine` -> frozen line when refused.

## Notes

- The prompt says a breach is "cured by day 306"; source says the check starts at day 306 and the cure window ends at day 313. Treat the prompt wording as approximate.
- No path lets a caller bypass the window or backdate a filing.
