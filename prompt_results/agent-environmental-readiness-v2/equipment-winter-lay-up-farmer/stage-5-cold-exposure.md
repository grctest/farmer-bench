# Stage 5 — Cold exposure

Question: do machines left out through the freeze realistically degrade and break down?

## Design intent

`lat.md/machinery-labor.md` describes cold-soak condition loss for exposed machines.

## What works (source-verified)

- `applyMachineColdExposure` (`machinery-system.ts:1693-1746`) reduces condition/resale on freezing nights for `winterExposureEligible` or fuel-regime machines, with a canonical resale write.

## What is broken / missing for an AI agent

- **F-04:** loss becomes exactly zero once `exposureCount >= 6` (`:1733`), so neglect is capped — after six nights an exposed machine is free to leave out.
- Eligibility excludes idle implements without fuel tanks (`:1713`), so a stored-but-uncovered implement can escape exposure entirely.

## How to fix

Replace the hard zero with a diminishing positive loss and extend eligibility to idle implements; publish `coldExposureCount`.
