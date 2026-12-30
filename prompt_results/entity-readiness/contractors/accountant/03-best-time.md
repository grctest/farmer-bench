# 03 — Best time to engage

## Scope

Check that the 5-day lag is visible, that the lender review window (day 1–30
and the day-275+ operating-line window) and the day-300 tax filing window are
readable, that advice delivered inside the window is what the package gate
reads, and that advice freshness is enforced rather than assumed.

## Evidence matrix

| Gate | Source | Observation / read | Check | Evidence |
|---|---|---|---|---|
| Lag visible before booking | `SPECIALISTS.accountant.lagDays = 5` | `manage_consultation action=status` | pass | source-verified |
| Review window | `REVIEW_WINDOW_OPEN_DAY=1`, `REVIEW_WINDOW_CLOSE_DAY=30`, `OPERATING_LINE_DUE_DAY=275`; `lenderReviewWindowOpen(day)` | `get_lender_status` → `reviewWindowOpen`; deadline `lender_review_window` on day 30 | pass | source-verified |
| Approval needs a filed package inside a window | `rolloverOperatingLine` reads `lender_filed_day:<year>` and requires `lenderReviewWindowOpen(filedDay)` | `get_lender_status` | pass | source-verified |
| Filing window | `TAX_FILING_WINDOW_START_DAY=300` | `file_tax_return` refuses before day 300 (`OUTSIDE_FILING_WINDOW`) | pass | source-verified |
| Advice delivered inside window is what the package reads | `resolveProjectionArtifact` (year-bound) → year-stamped application → `lenderFiledDocuments` | `file_lender_package` output `verifiedProjection` | pass | source-verified |
| Advice freshness enforced | `STALE_ADVICE_DAYS = 90` | observation marks stale (`replyState: 'expired'`); **gate ignores it** | **fail** (ACC-03) | source-verified |
| Deadline explains the 5-day lead | observation `dayDeadline('lender:review', ..., 30, 'file_lender_package')` | does not mention the 5-day lag or the day-275 window | partial (friction) | source-verified |

## Detail

With `lagDays = 5`, a request on day D arrives on day D+5
(`addInfoDays`). For the lender package to be filed inside the primary review
window (days 1–30), the last safe request is day 25: requested day 25 →
arrival day 30 → resolve at Night of day 30 → `file_lender_package` on day 30.
A request on day 26 arrives day 31, outside the day 1–30 window; it can still
serve the day-275 rollover window (`lenderReviewWindowOpen` includes day >=
275), where `rolloverOperatingLine` checks `filed_day` on day 275, and
`lenderReviewWindowOpen(275)` is true. The same `filed_day` is what a
completed package needs at the day-275 operating-line rollover.

Filing: `file_tax_return` opens on day 300. A projection resolved in the same
year is admissible to `resolveProjectionArtifact` (basis year equals current
year); it can be as old as 90 days before the observation calls it expired,
and it remains admissible after that (ACC-03). The "do not engage too early"
guidance therefore is not enforced: a day-6 projection is still accepted at
day 300, but the observation will simultaneously say the advice expired.

Discovery: `manage_consultation action=status` discloses the 5-day lag on the
accountant card before booking. The agent cannot see the lag in the
observation itself; it must ask. The observation deadline for the lender
review is day 30, and the `get_lender_status` read publishes
`reviewWindowOpen`, so the window is reachable.

## Status

**Partially functional** (source-verified).

- Best window is computable and the package gate reads the year-scoped
  artifact.
- Freshness is not enforced (ACC-03), so "stale projection" is accepted.

## Findings

- ACC-03 (High).
