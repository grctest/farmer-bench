# Stage 4 — Nightly life and deadlines (operating line)

Verdict: **Fully functional**. Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Nightly accrual | `src/farmbench/engine/finance-system.ts#createFinanceSystem` → `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` every night | Pass |
| Automatic draw | `interestAccrualNight` sweeps negative cash into the line up to `operatingLineCents - debtCents` via `borrowOperatingLine` | Pass |
| Specific deadline | `src/farmbench/engine/lender.ts#OPERATING_LINE_DUE_DAY = 275`; review window days 1–30 and again from day 275 (`#lenderReviewWindowOpen`) | Pass |
| Covenant date | `#COVENANT_CHECK_DAY = 306`, checked every night from then on in `#checkLenderCovenants` | Pass |
| Missed-deadline path | `#rolloverOperatingLine` freezes the line at `min(operatingLineCents, debtCents)` and emits `OPERATING_LINE_FROZEN` with the reason; it does not seize assets or crash | Pass |
| Terminal path is separate | `#covenantsNight` sets `mandatoryPaymentFailure` only when cash < −200,000 and `debtCents >= operatingLineCents`; `bankruptcyReason` then reports it | Pass |

## Trace

- Night order: `interestAccrualNight` → … → `settlementSweepsNight` → `covenantsNight` in `src/farmbench/engine/finance/lending-night.ts`.
- Persisted markers: `line_frozen:<year>` in `programsState.applications`; `COVENANT_BREACH_PREFIX`, `COVENANT_WAIVER_PREFIX`, `LENDER_CURE_BY_PREFIX`, `COVENANT_DEFAULT_PREFIX`.
- Observation: `OPERATING_LINE_FROZEN` notice, `COVENANT_WAIVER` notice, `COVENANT_DEFAULT` notice.

## Findings

None at this stage. The missed-deadline path is specific and non-destructive; the terminal insolvency path is the documented bankruptcy gate rather than a silent failure.
