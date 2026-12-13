# Stage 4 - Review windows

**Verdict: Executed and Effective in source. Filing is year-stamped, the rollover is package-gated and freezes the line on failure.**

`file_lender_package` records year-stamped document markers, `lenderFiledDocuments` reads only the current year (legacy unprefixed docs still count), package completeness drives the operating-line limit and spread, and the day-275 rollover freezes the line at current debt when the package is incomplete or a breach is open.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `file_lender_package` | `finance-credit.ts:599-737` | source-verified |
| Exposed | `get_lender_status` | `finance.ts:1379` | source-verified |
| Reachable | recognized document names | `LENDER_PACKAGE_DOCUMENTS` via `lenderPackageStatus` (`lender.ts:109-120`) | source-verified |
| Effective | documents are year-stamped | `lenderFiledDocuments(applications, yearIndex)` (`lender.ts:596-640`) | source-verified |
| Effective | prior year cannot satisfy this year | `Number(head) !== yearIndex → continue` (`:621-627`) | source-verified |
| Effective | a projection must carry content | `verifiedProjection` filter (`:634-647`) | source-verified |
| Effective | package drives limit and spread | `operatingLineLimit` (`:401-439`): incomplete → `INCOMPLETE_PACKAGE_LIMIT_PCT`, spread pts | source-verified |
| Effective | review window days | `lenderReviewWindowOpen` (`:122-135`); `OPERATING_LINE_DUE_DAY` rollover (`rolloverOperatingLine` `:1223-1270`) | source-verified |
| Effective | rollover decision | `operatingLineRollover` (`:978-1020`): breach blocks, incomplete package recorded | source-verified |
| Effective | freeze is persisted | `operatingLineCents = frozen` (`:1240-1250`), `line_frozen:<year>` marker | source-verified |
| Observable | frozen notice | `NOTICE-LINE-FROZEN-*` (`:1252-1266`) | source-verified |
| Settled | no cash posting on filing | no ledger write in the filing branch | source-verified |
| Repeatable | duplicate filing | documents dedupe by `indexOf` (`lender.ts:648-651`) | source-verified |
| Runtime | a review season | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| A caller-named projection cannot pass | `verifiedProjection` requirement (`lender.ts:634-647`) | source-verified |
| An unfiled package is not a skip | rollover runs regardless and treats it as incomplete (`:997-1010`) | source-verified |
| Frozen line cannot be re-expanded by tool | no tool writes `operatingLineCents` upward after freeze in this path | source-verified (within this path) |
| Incomplete package tightens terms | `INCOMPLETE_PACKAGE_LIMIT_PCT`, `INCOMPLETE_PACKAGE_SPREAD_PTS` (`:401-439`) | source-verified |

## Gaps

- The day-1/day-30 boundaries beyond `lenderReviewWindowOpen`'s two windows and the day-306 covenant start were not re-derived as separate behaviours; marked not fully verified.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
