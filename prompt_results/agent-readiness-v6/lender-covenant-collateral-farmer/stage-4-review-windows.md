# Stage 4 - Review windows

`file_lender_package` and status reads, package completeness effects, boundary
days, rollover decisions and frozen-line recovery.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | pass | `file_lender_package` (`src/farmbench/tools/registry/finance-credit.ts:570`); `get_lender_status`. |
| Reachable | pass | Any day; terms count only inside the review window (`finance-credit.ts:655`). |
| Executed | pass | Files year-stamped markers and recomputes line limit/spread (`:643-680`). |
| Effective | pass | Incomplete package shrinks limit and widens spread (`src/farmbench/engine/lender.ts#operatingLineLimit`, `:378-399`). |
| Observable/recoverable | partial | Status shows gaps, but a frozen line has no unfreeze path (F-43-3; corrected from the original F-43-4 cross-reference). |
| Settled/durable | pass | Markers are year-stamped; prior year cannot satisfy this one (`finance-credit.ts:634-652`). |
| Repeatable/economical | pass | Duplicate documents are filtered (`:649-652`). |

## Trace

- Public tool/action and schema: `file_lender_package {documents[], projectionArtifactId?}`.
- Registration/availability: provider-visible.
- Handler: finance-credit entry (`:570-699`).
- Engine mutation: applications markers, line-limit/spread funds, filed-day fund.
- Scheduler/Night caller: `src/farmbench/engine/lender.ts#rolloverOperatingLine` (`:1126`) at day 275.
- Persisted state/invariants: `lender_doc:<year>:<doc>`, `lender_line_limit:<year>`, `lender_line_spread:<year>`, `line_frozen:<year>`.
- Observation/alert: `NOTICE-LINE-FROZEN` (`lender.ts:1150-1158`).
- Ledger/NAV: line limit affects available credit.
- Source symbol: `src/farmbench/engine/lender.ts#lenderPackageStatus` (`:109`), `#operatingLineRollover` (`:881`), `#rolloverOperatingLine` (`:1126`); `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` (`:71`).
- Evidence class: source-verified.

## Notes

A named-only `cash_flow_projection` is refused with `MISSING_DOCUMENT` unless a
verified accountant artifact id resolves (`finance-credit.ts:596-633`), which
prevents a forged document name from buying full terms. Filing is idempotent.
The recovery gap is in rollover, not filing.
