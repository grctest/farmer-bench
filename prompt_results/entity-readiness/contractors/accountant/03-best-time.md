# Stage 3 — Best time to engage

**Entity:** `accountant` · **Evidence:** source-verified only; runtime not re-probed.
**Fixed context:** seed `contractors-accountant`, ruleset `realism_v1`, canonical opening, horizon 365 days.

## Evidence matrix

| # | Claim | Evidence class | Source |
|---|---|---|---|
| 3.1 | The annual lender review window is day 1–30, and reopens at the operating-line due day 275 | source-verified | `lender.ts#REVIEW_WINDOW_OPEN_DAY/REVIEW_WINDOW_CLOSE_DAY/OPERATING_LINE_DUE_DAY` (45–51), `#lenderReviewWindowOpen` (128–136) |
| 3.2 | Filing outside the window prices the package as incomplete (80% limit, +1 pt spread) even when every document is present | source-verified | `registry/finance-credit.ts#file_lender_package` (689–702); `lender.ts#operatingLineLimit` (384–409) |
| 3.3 | The 5-day lag is `addInfoDays(clock, 5)`, and the reply resolves only at the Night of the arrival day | source-verified | `consultation.ts#requestConsultation` (478–481); `#advanceConsultationNight` (607–611); `finance-system.ts` line 184 |
| 3.4 | The reply is first actable on arrival day + 1 (morning), so the last request day that can file in day 1–30 is day 24, not day 25 | source-verified | as 3.3; `clock.ts#PHASES` (line 4); `phase-advance.ts#advanceInteractivePhase` (229–271) |
| 3.5 | To have the projection before the day-275 rollover the request must land by day 269 | source-verified | as 3.3–3.4; `lender.ts#rolloverOperatingLine` (1264–1299) |
| 3.6 | The agent can see the review-window state, the line due day and the reply arrival day before/at booking | source-verified | `registry/finance.ts` `get_lender_status` (`reviewWindowOpen` at 1666, `line_due` at 274); request result `arrivalDay` (`registry/consultation.ts` 197–203) |
| 3.7 | Advice freshness is not enforced by the lender gate, so "too early" is never punished | source-verified | `consultation.ts#resolveProjectionArtifact` (1711–1732); `finance-credit.ts#file_lender_package` (636–667) |
| 3.8 | The opening state has no borrowing-base-eligible collateral (herd has no tag, lots have no warehouse receipt, parcel is leased, no prepaid inputs), so the line limit is 0 at day 1 | source-verified | `scenario.ts` opening state (767–816), `INVENTORY` (198–221), `LIVESTOCK` (223–237), parcels (576–581); `lender.ts#eligibleCollateralFromState` (238–311) |

## Full trace

- **Public tool/action and schema.** `manage_consultation action=request` with `specialistId:'accountant'`, `topic:'finance'`, `brief` (≥ 12 chars); the response carries `{id, costCents, specialistId, arrivalDay}`.
- **Registration and availability predicate.** `observe` / `M/A/E`; the request can be made in the morning, afternoon or evening of any day, but not at Night.
- **Handler.** `registry/consultation.ts` request branch (174–210).
- **Engine mutation.** Fee posting + record; reply later at Night (`advanceConsultationNight` 593–788).
- **Scheduler/Night caller.** `finance-system.ts` line 184.
- **Persisted state and invariants.** `arrivalYearIndex/arrivalDay` on the record (513–516); `expiresYearIndex/Day` = arrival + 90 (498, 520–521).
- **Observation/alert.** Pending card publishes `arrivalDay` and `deadlineDay` (`consultationAlerts` 1463–1480).
- **Ledger/NAV settlement.** Fee at booking (stage 10); the projection only changes lender pricing when filed (3.2).
- **Exact source symbols.** `REVIEW_WINDOW_OPEN_DAY`, `REVIEW_WINDOW_CLOSE_DAY`, `OPERATING_LINE_DUE_DAY`, `lenderReviewWindowOpen`, `operatingLineLimit`, `addInfoDays`, `advanceConsultationNight`.
- **Evidence class.** Source-verified.

## Gate verdict

- **Reachable/observable: partial.** Lag, arrival day and review-window state are visible before commitment; the exact "last useful request day" is not published and is one day earlier than the naive `arrivalDay ≤ 30` arithmetic because resolution is at Night (ACC-M3).
- **Effective: no.** The projection's age is not checked, so an early request is not penalized as stale even when it is (ACC-H2).

## Best-time arithmetic (source-derived)

- First window (file by day 30): request day ≤ 24 → arrival ≤ 29 → Night 29 → actable day 30.
- Day-275 rollover: request day ≤ 269 → arrival ≤ 274 → Night 274 → actable day 275.
- Last request of the year: day ≤ 360; day 361+ is refused because arrival would cross the year (`requestConsultation` 482–494).
- Economically, at the opening state the borrowing base is 0, so the projection's marginal line value is 0 and the fee is a loss (stage 12). The best economic time is after collateral is pledgeable/receipted and the package is otherwise complete, not necessarily the day-1 window.

## Findings

- [ACC-M3](findings-and-fixes.md#acc-m3) (arrival day vs first actable day).
- [ACC-H2](findings-and-fixes.md#acc-h2) (freshness not enforced, so early advice stays accepted).
- [ACC-H1](findings-and-fixes.md#acc-h1) (an early projection also writes an early tax-filing marker).
