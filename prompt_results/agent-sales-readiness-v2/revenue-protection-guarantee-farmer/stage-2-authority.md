# Stage 2 - Authority

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `calibrated-finance.ts#rmaProducerPremiumCentsPerAcre`, `#rmaHarvestPriceCentsPerBu`, `#rmaClaimTimeliness`, callers `insurance-engine.ts:310-348`, `:390-392`, `:1091`.

## What works

- Premium is `rmaProducerPremiumCentsPerAcre(crop, coverage) × acres` (`insurance-engine.ts:348`), and the harvest price is `rmaHarvestPriceCentsPerBu` unless the policy already carries one (`:333`, `:390-392`).
- An unknown crop id is rejected with the allowed list (`insurance.ts:295-303`), so a caller cannot invent a profile.
- Timeliness is decided by `rmaClaimTimeliness` (`:1091`), not a caller date.
- A caller-supplied price or APH is not accepted at enrollment; the policy is built from the profile and history.

## What is broken

No defect: the profile is the authority.

## Fix

None.
