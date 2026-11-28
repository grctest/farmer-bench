# Stage 4 — Review windows

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
`file_lender_package`, `get_lender_status`; recognized documents, duplicate filing, incomplete-package limit/spread effects, day boundaries, rollover decisions, frozen-line recovery.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | filing/status tools registered once. | source-verified |
| Reachable | review-window/day gates. | source-verified |
| Executed | package status written; rollover at Night. | source-verified |
| Effective | limit/spread from package completeness. | source-verified |
| Observable/recoverable | package gaps surfaced. | source-verified |
| Settled/durable | package status persists. | source-verified |
| Repeatable/economical | duplicate filing guarded; frozen-line recovery. | source-verified |

## Complete trace
- **Tool/action and schema:** `file_lender_package`, `get_lender_status`.
- **Handler:** `tools/registry/finance-filings.ts` / `finance.ts#get_lender`.
- **Engine mutation:** `lender.ts#lenderPackageStatus:97` / `#operatingLineRollover` / `#rolloverOperatingLine`.
- **Scheduler/Night caller:** `lending-night.ts#interestAccrualNight`.
- **Persisted state/invariants:** filed-document markers.
- **Observation/alert:** review-window notices.
- **Ledger/NAV:** rate step-up once on incomplete package.
- Exact symbols: src/farmbench/engine/lender.ts#lenderPackageStatus:97 / #operatingLineRollover / #rolloverOperatingLine; src/farmbench/engine/finance/lending-night.ts#interestAccrualNight.

## Positive path
File a complete package inside the window; assert full line limit.

## Negative / guard path
Miss the window; assert frozen line and spread step-up; recover by filing.

## Findings raised in this stage
None. L-43-4 fixed (single `lenderPackageStatus` helper).

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
