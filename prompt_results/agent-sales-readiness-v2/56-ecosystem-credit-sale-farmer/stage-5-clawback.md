# Stage 5 - Clawback

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback` (833), `#cancelEcosystemEnrollmentRecord` (658), `#ecosystemYearsHeld` (877), `src/farmbench/tools/registry/programs.ts` cancel handler (1721-1804).

## What works

- Before the permanence years are held, cancelling claws back **twice** the paid amount (`permanence_breach`); a stated reversal percentage claws back that share (`reversal`).
- The programs cancel handler posts the clawback to cash for what it can pay, with the remainder as a payable, and applies a buyer/community standing hit of `min(25, round(clawback/10,000))` (`programs.ts:1741-1804`).
- `ecosystemYearsHeld` uses a day-adjusted count shared by the preview and the handler, so a record one day short of an anniversary is not treated as a full year.

## What is broken

No defect: the clawback debits cash/payable and reduces standing.

## Fix

None.
