# Stage 8 - Settlement and evidence

- Status: **works** (not cosmetic).
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: all settlement helpers above; `scoring.ts#scoreFarmRun`.

## What works

Within a 365-day year an agent can enroll (registry fee posted), verify (credits issued from state-backed evidence), settle manually or let the Night sweep settle, and cancel with clawback. Each leg is a balanced ledger posting keyed against replay, the NAV bucket moves between verification and settlement, and the standing hit on clawback is persisted. The value flow is therefore real, observable and correctly settled, with the two divergences noted in stages 4 and 6.

## What is broken

No additional defect.

## Fix

See F56-1 and F56-2.
