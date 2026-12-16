# Stage 5 - Late liability

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/ancillary-income.ts#customWorkLateLiabilityCents` (148), `src/farmbench/tools/registry/finance.ts` (3031-3034, 3129-3137), `src/farmbench/engine/finance.ts#postCustomWorkLateLiability`.

## What works

- Liability is `round(promised × (0.25 + 0.1 × min(daysLate,10)))` for late work and is capped at the recorded income; it is debited to `losses` and reduces the cash posted (`netCents = margin - liability`), so a late job costs money.
- The late path requires a real neighbour client id (`UNKNOWN_NEIGHBOUR` otherwise) and is once-keyed (`custom_work_late:<order>:<machine>`), so a replay cannot double-charge.
- `customWorkLateLiabilityCents` also has a live caller in the custom-job market (`custom-job-market.ts:407-414`).

## What is broken

No defect: cash and standing both move.

## Fix

None.
