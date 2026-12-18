# Stage 3: Rating event

Verdict: **Pass** · Evidence class: **source-verified** (no runtime probe)

Claim under test: `applyCreditRatingEvent` changes standing and future eligibility from persisted defaults.

## Evidence matrix

| Gate | Result | Evidence (exact symbol / line) |
|---|---|---|
| Exposed | Pass | `get_credit_status` (`tools/registry/finance.ts:1262`), `get_lender_status` (`:1500`), `get_insolvency_status` (`:1778`); rating disclosed in `defaultReceipt` (`credit.ts:250-258`). |
| Reachable | Pass | A real defaulted term loan (`finance.ts#serviceDueTermLoans` path, `:683`) or an open covenant default (`lender.ts:1229`) calls `recordLoanDefaultConsequences` → `applyCreditRatingEvent`. |
| Executed | Pass | `applyCreditRatingEvent` (`credit.ts:637-658`) filters old `credit_rating:` entries and appends exactly one new marker; `creditRatingFromApplications` (`:583`) reads the last marker (default `B`). |
| Effective | Pass | `creditProductAvailable` refuses `D` with `NO_NEW_CREDIT` (`:785-787`); `request_credit` denies `D` via `deniedForRating` (`finance-credit.ts:316-318`); a loan default also lowers lender reputation (`recordLoanDefaultConsequences:667-677`) which raises term-loan interest through `lenderStandingTermFactor` (`credit.ts:902`, `finance.ts:458`). |
| Observable / recoverable | Pass | Rating and `standingBand` published by `lenderReadoutExtras` (`lender.ts:1418`); `OVERDRAFT_DISTRESS` notice (`credit.ts:761-774`). Recovery path is later good events through `applyRatingEvent` (`profitable_season`, `land_equity_gain`, `:604-628`). |
| Settled / durable | Pass | Marker lives on persisted `programsState.applications`; Night pass `finance/lending-night.ts:167` calls `applyOverdraftDistress` once per day and the fee marker is year-scoped (`:722`). |
| Repeatable / economical | Pass | `applyRatingEvent` clamps to `A..D` (`:624-627`) so repeated damaging events cannot compound past `D`; the fee marker `distress_fee:<yearIndex>` prevents a second fee in the same crop year (`:723-725`). |

## Complete trace

- **Public tool / handler:** read-only `get_credit_status`/`get_lender_status`/`get_insolvency_status`; there is no direct agent tool that writes a rating — rating changes only as a consequence of a real default/distress (correct authority design).
- **Mutation:** `applyCreditRatingEvent(state, event)` sets `CREDIT_RATING_PREFIX + rating` (`credit.ts:637-658`); callers:
  - `recordLoanDefaultConsequences` (`:667`) → `applyCreditRatingEvent(state, 'defaulted_loan')`, invoked from `engine/finance.ts:683` (scheduled term-loan default) and `engine/lender.ts:1229` (covenant default).
  - `applyOverdraftDistress` (`:706`) writes the `overdraft` rating inline via `applyRatingEvent` (`:751-758`) because it also posts the fee in the same state transition.
- **Night caller:** `src/farmbench/engine/finance/lending-night.ts#settlement...:167` calls `applyOverdraftDistress(next, clock)` after covenant check and line rollover.
- **Observation:** `creditRatingFromApplications` is the single reader; `lenderReadoutExtras`/`lenderStandingBand` publish the band; notice `OVERDRAFT_DISTRESS` names the rating downgrade.
- **Ledger effect:** the rating event itself posts nothing; its loan-default companion posts the default and reputation hit; the overdraft distress companion posts a balanced 10,000-cent fee (`:726-742`).
- **Invariant:** one marker prefix (`CREDIT_RATING_PREFIX`), one reader, one bounded transition table. No caller-supplied rating is accepted anywhere on this path.

No findings on Stage 3. Note the *consequence* defects are recorded in Stage 4 (F-02/F-03): eligibility for `request_credit` is rating-gated, but the operating-line draw is not. Runtime success is not claimed.
