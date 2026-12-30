# Stage 4 — Lender review windows and package rollover

**Stage verdict:** Partially functional. The filing tool, evidence checks, review-window boundaries, line-limit haircut, day-275 freeze, day-306 covenant check, and cure deadline are source-present. The complete first-year package is unreachable because `prior_year_tax_return` cannot exist in year zero, so the promised day-275 rollover cannot occur in the canonical 365-day season. A later re-filing outside the window can also degrade an already timely package.

## Review-window matrix

| Element | Source | Window / threshold | Effect | Evidence |
| --- | --- | --- | --- | --- |
| Review window predicate | `src/farmbench/engine/lender.ts#lenderReviewWindowOpen` | days 1–30 inclusive, or any day `>= 275` | Governs whether an incomplete package receives the 0.8 limit haircut and one-point spread; also controls whether a filed package is eligible for rollover | source-verified |
| Package completeness | `src/farmbench/engine/lender.ts#lenderPackageStatus` | six documents: balance sheet, cash-flow projection, prior-year tax return, insurance proof, lease copies, crop plan | `complete` is true only when all six are present | source-verified |
| Package filing | `src/farmbench/tools/registry/finance-credit.ts#file_lender_package` | | M/A/E; records state-backed evidence and year-stamped markers; returns `packageComplete`, `missingEvidence`, `inReviewWindow`, `lineLimit`, `standingBand` | source-verified |
| Evidence integration | `src/farmbench/tools/registry/finance-credit.ts#lenderDocumentEvidence` | | Resolves ledger balance sheet, prior-year tax return, policies, lease agreements, and current-year crop plans; cash-flow projection must be a verified accountant artifact | source-verified |
| Line-limit pricing | `src/farmbench/engine/lender.ts#operatingLineLimit`; `src/farmbench/engine/lender.ts#LENDER_BAND_TERMS` | `min(tier cap, borrowing base)`; incomplete package ×0.8 and +1 spread; RESTRICTED ×0.8 and +1 spread | Persists `lender_line_limit:<year>` and `lender_line_spread:<year>` funds | source-verified |
| Day-275 rollover | `src/farmbench/engine/lender.ts#rolloverOperatingLine`; `operatingLineRollover` | due day 275; requires a package filed in an open review window and no open breaches | If it rolls, restores a previously frozen line; otherwise freezes `finance.operatingLineCents` at current debt and records `line_frozen:<year>` | source-verified |
| Day-306 covenant check | `src/farmbench/engine/lender.ts#checkLenderCovenants` | day 306; cure deadline 313 | Waiver fee, spread step-up, cure marker, and default after the cure day | source-verified |

## LCF-01 — Complete year-zero package and rollover are structurally unreachable

`src/farmbench/tools/registry/finance-credit.ts#lenderDocumentEvidence` returns no evidence for `prior_year_tax_return` whenever `yearIndex < 1`:

```text
case 'prior_year_tax_return':
  if (yearIndex < 1) return { enablingTool: 'advance_one_day' };
```

A canonical run starts at `initialClock()` with `{ yearIndex: 0, day: 1, ... }` and a 365-day benchmark has only one crop year (`DAYS_PER_CROP_YEAR = 365`, `TICKS_PER_CROP_YEAR = 1460`). No `tax_filed:0` or prior-year marker exists in the opening state, and `file_tax_return` can only produce a marker for the current year (and only after day 300). Therefore:

1. `file_lender_package` can never record a complete six-document package in year zero. `packageStatus.complete` is always false, so the 0.8 limit haircut and +1 spread apply whenever a package is filed.
2. `rolloverOperatingLine` requires `packageStatus.complete` and an in-window filing. Because that is impossible in the whole 365-day season, the day-275 operating line always freezes at current debt rather than rolling forward.
3. `get_lender_status` does surface the missing evidence and the `advance_one_day` hint, but advancing one day never creates a prior-year return; it only reaches year 1 after the benchmark horizon.

This is **source-derived arithmetic**, not a runtime observation. It is a **High** obstruction to the persona's lender-relationship edge in the specified 365-day horizon. The fix is to give year-zero runs a state-backed substitute (for example an opening-year financial statement or a lender-accepted `no_prior_return` evidence rule) and make `lenderPackageStatus` aware of it; a future-year run may keep the existing marker rule. Positive regression: a year-zero farm with the other five documents and a verified projection reaches `packageComplete: true` and rolls at day 275. Negative regression: a year-zero farm missing the projection remains incomplete.

## LCF-06 — Re-filing outside the window can destroy timely package terms

`file_lender_package` always computes `inReviewWindow` from the *current* `state.clock.day` and always writes `lender_filed_day:<year>` to that same day (`src/farmbench/tools/registry/finance-credit.ts#file_lender_package`). It also recomputes the persisted line limit with `inReviewWindow ? packageStatus : { complete: false, ... }`.

Consequently, if an agent files a complete package during days 1–30 and later calls `file_lender_package` again on day 31–274 (even to re-submit the same documents or to add a cursor/dry administrative check), the day is now outside the window, so:

- `lender_filed_day` is overwritten with the later day;
- the persisted line limit is recomputed with an incomplete-package haircut (0.8) and +1 spread;
- the day-275 rollover check sees `filedInWindow === false` and refuses to roll forward.

This is a **Medium** source-verified regression risk because the tool has no idempotent "keep first timely filing" rule. The fix is to preserve the earliest in-window filed day, and to avoid re-pricing an existing timely package when a later call adds no new evidence.

## Window boundary behavior

- `lenderReviewWindowOpen(1)` and `lenderReviewWindowOpen(30)` are true; `lenderReviewWindowOpen(31)`–`274` are false; `275` and later are true. This matches the documented first and second window boundaries.
- `file_lender_package` can be called at any time in M/A/E; filing outside the window is accepted as a record of the evidence but is priced at incomplete terms. That is a deliberate "window matters" behavior, but it conflicts with the re-file rule above.
- `get_lender_status` reports `reviewWindowOpen`, `package.missing`, `lineLimit`, `persistedLineLimitCents`, `persistedSpreadPts`, and `rollover` so the agent can reason about the boundary.

## Gate assessment

| Gate | Result | Reason |
| --- | --- | --- |
| Exposed | Pass | `file_lender_package` and `get_lender_status` are registered, phase-open, and schema-exposed. |
| Reachable | Partial | Evidence paths are real, but the year-zero `prior_year_tax_return` is unreachable, so complete-package status is unreachable. |
| Executed | Pass | Filing resolves evidence, writes markers, and returns the package state. |
| Effective | Partial | Line limit/spread and rollover use state-derived package status; the rollover cannot fire in the whole first-year horizon. |
| Observable and recoverable | Pass with caveat | Missing evidence and enabling tools are returned; re-filing outside the window can silently worsen terms. |
| Settled and durable | Pass | Markers are year-stamped in `programsState`; line-limit/spread are in `funds`; no tree mutation. |
| Repeatable and economical | Partial | Repeat filing does not add duplicate documents; it can still overwrite filing-day metadata and degrade terms. No runtime probe. |

## Evidence class

All claims in this file are **source-verified** current-source findings plus **source-derived arithmetic** for year-zero impossibility. No runtime probe was performed.
