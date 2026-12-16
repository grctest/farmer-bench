# Stage 3 - Premium split

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/engine/insurance.ts#insurancePremium` (22), `src/farmbench/engine/insurance-engine.ts#insuranceSubsidyCents` (497), `src/farmbench/engine/finance/insurance-night.ts:75`.

## What works

Gross premium is liability × rate from the published table; `insuranceSubsidyCents(gross, subsidyPct)` returns `round(gross × (1 - subsidyPct))`, the farmer-paid share. The Night billing pass posts only that unsubsidised share to cash (`insurance-night.ts:75`), so the federal share never touches farm cash and the split is not caller-controlled. A policy with no explicit deadlines defaults to the live RMA calendar.

## What is broken

No defect: the subsidy share comes from the published rates.

## Fix

None.
