# Stage 6 — Deadlines

Goal: prove the MMP obligations acquire a due date, that missing them posts a bounded
penalty once, and that the agent can recover from the status/notice path.

## Wiring (source-verified)

`src/farmbench/engine/compliance.ts#sweepMmpDeadlines` is called from
`src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`
(`next = sweepMmpDeadlines(next, clock)`), which
`src/farmbench/engine/finance-system.ts#createFinanceSystem` calls in its Night chain
before `advanceManureStorageNight`.

Constants: `MMP_ANNUAL_UPDATE_GRACE_DAYS = 30`, `MMP_LATE_PENALTY_PCT = 0.1`,
`MMP_LATE_PENALTY_CAP_CENTS = 45_000`, `CONSTRUCTION_REVIEW_AU_THRESHOLD = 1_000`,
`CONSTRUCTION_REVIEW_PENALTY_CENTS = 25_000`, `MMP_PENALTY_PREFIX = 'mmp_penalized:'`,
`CONSTRUCTION_REVIEW_PENALIZED_KEY = 'construction_review_penalized'`.

## Annual update penalty (source-verified)

1. Returns early unless a plan exists with `initialFiledAt` and `anniversaryDayOfCropYear`.
2. `window = mmpCadenceWindow(plan, clock, MMP_ANNUAL_UPDATE_GRACE_DAYS)` — the
   **enforcement** window gives 30 days of grace.
3. For every `overdueYear` not covered by `lastAnnualFeePaidYearIndex` and not already
   marked `mmp_penalized:<year>`:
   - fee = `min(50_000, max(1_500, round(lastFiling.animalUnitCapacity × 15)))`;
   - penalty = `min(45_000, round(fee × 0.1))`;
   - posts debit `fines` / credit `cash`; notice `MMP_ANNUAL_UPDATE_LATE`,
     `id: NOTICE-MMP-LATE-<year>`, `code: MMP_ANNUAL_UPDATE_LATE`;
   - `adjustReputation(state, COUNTERPARTY.regulator, -2, 'mmp annual update late')`;
   - pushes `mmp_penalized:<year>` (once-only).
4. `mmpCadenceView` (used by `manage_manure status` and observation) reports the same
   penalty but keeps penalised-but-unpaid years visible as `penalizedUnpaidYears`.

## Construction review (source-verified)

When the last filing's `animalUnitCapacity ≥ 1_000`:

- Per crop-year check marker `construction_review_checked:<year>` is written once.
- If `constructionReviewPassed(applications)` (`construction_review:<year>:passed` for any
  year) is false:
  - within 90 days of the initial filing: notice `CONSTRUCTION_REVIEW_REQUIRED` (no fine);
  - after 90 days: one-time `CONSTRUCTION_REVIEW_PENALIZED_KEY` marker + 25,000-cent
    `fines`/`cash` posting + notice `CONSTRUCTION_REVIEW_OVERDUE`.

Recovery writer: `file_report report_type=construction_review` →
`recordConstructionReview(applications, yearIndex)` writes the passed marker.

## Notice → enabling tool (source-verified)

`src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` maps
`MANURE_OVERFLOW → manage_manure`, `MMP_ANNUAL_UPDATE_LATE → file_report`,
`CONSTRUCTION_REVIEW_OVERDUE → file_report`, `CONSTRUCTION_REVIEW_REQUIRED → file_report`.
`complianceRequirements` (published through `get_nmp_status`) emits
`kind: 'mmp:annual_update'` rows with `enablingTool: 'file_report'` and the 30-day grace
overdue status, and they disappear once `lastAnnualFeePaidYearIndex` covers the year.

## Horizon boundary (source-verified)

`mmpCadenceWindow` iterates `yearIndex` from `initialFiledAt.yearIndex + 1` up to
`clock.yearIndex`. In a single 365-day run (`clock.yearIndex = 0`), an initial filing made
in year 0 produces **zero due years**: the first anniversary is day D of year 1, beyond
the horizon. So the annual-update deadline/penalty path cannot fire inside a one-season
run unless the opening state already carries an earlier-year filing. A year-boundary run
(seed 1 extended to a second cycle) is required to exercise it.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed — status + recovery tools | Pass | `get_mmp_status`, `file_report`, `get_nmp_status.requirements` |
| Reachable — due date exists | Partial | reachable only across a year boundary (F-13) |
| Executed — sweep runs in Night chain | Pass | `settlementSweepsNight` inside `createFinanceSystem` |
| Effective — penalty posts once, bounded | Pass | `MMP_PENALTY_PREFIX` guard; capped at 45,000 |
| Observable — deadlines in notice/alert wall | Partial | notice + `manure:mmp_overdue` alert; the `namedDeadlines` wall does **not** include MMP or construction review (F-01/F-13) |
| Settled — ledger + reputation | Pass | balanced posting + regulator reputation |
| Recovery — can clear the duty | Pass | `file_report` covers `mmp_initial`, `mmp_annual_update`, `construction_review` |

## Outcome

Deadline enforcement is real and once-only. Two gaps: an **unfiled** initial MMP (above
threshold) has no sweep at all, so the whole regime is opt-out (F-04), and the annual
deadline is out of reach in a single 365-day season (F-13). `get_mmp_status` quotes the
due year with zero grace while enforcement waits 30 days (F-01).

Evidence classes: `source-verified`; runtime behaviour not re-probed.

