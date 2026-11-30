# Stage 4 — Review windows (lender-covenant farmer)

Stage verdict: **Fully functional by source.** Evidence: **source-verified**.

## Scope
`file_lender_package`, `get_lender_status`: recognized documents, duplicate filing, incomplete-package limit/spread effects, day-1/30/275/306 boundaries, rollover decisions, frozen-line recovery.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `file_lender_package:501` registered once. | source-verified |
| Reachable | Requires recognized documents in state. | source-verified |
| Executed | `lenderPackageStatus:99` is the single read authority; `rolloverOperatingLine:952`. | source-verified |
| Effective | Package completeness drives limit/spread and rollover; `operatingLineRollover:707`. | source-verified |
| Observable/recoverable | Status discloses package gaps and enabling tool (`finance.ts:204`). | source-verified |
| Settled/durable | Filing markers persist; `assertStateInvariants:115`. | source-verified |
| Repeatable/economical | Duplicate filing uses persisted package status; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `file_lender_package(documents, ...)`, `get_lender_status`.
- **Registration/availability:** `finance-credit.ts:501`; `finance.ts:1060`; `TOOL_REGISTRY:579`.
- **Handler:** lender package handler.
- **Engine mutation:** `lender.ts#lenderPackageStatus:99`, `#rolloverOperatingLine:952`, `#operatingLineRollover:707`.
- **Scheduler/Night caller:** covenant day/deadline entries at `finance.ts:203-207`; Night `interestAccrualNight:64`.
- **Persisted state/invariants:** filing/package markers; `assertStateInvariants:115`.
- **Observation/alert:** `get_lender_status`; `buildObservation:2702`.
- **Ledger/NAV:** spread/rate effects through finance settlement.
- **Exact symbols:** `src/farmbench/engine/lender.ts:99,707,952`; `src/farmbench/tools/registry/finance-credit.ts:501`; `src/farmbench/engine/finance/lending-night.ts:64`.

## Positive path
File a complete package before review; assert line stays open and spread unchanged.

## Negative / guard path
Miss the review window; assert incomplete-package limit/spread effects and recovery enabling tool. L-43-4 re-verified fixed (single package-status path).

## Findings raised in this stage
None (L-43-4 fixed).

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`, `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`. Historical stage analysis above is retained; no runtime probe was run.
