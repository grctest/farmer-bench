# Stage 4 - Bounded recovery

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `non-crop-insurance.ts#resolveNonCropLoss` (697), `#deriveNonCropLossCents`, `src/farmbench/engine/events-breadth.ts#eventMagnitude`, `src/farmbench/engine/events-breadth.ts#eventLossCents`.

## What works

The loss is resolved from state: an incident or event record (priced through `eventMagnitude`/`eventLossCents`) or the insured asset's own value. A caller `lossCents` hint is validated (positive safe integer, at most sum insured) and then only used as `min(hint, evidence.lossCents)` - it can lower, never raise, the recovery, and is echoed as clamped. Payout is further bounded by carried sum insured, the coinsurance share and the deductible. No caller figure can inflate the indemnity.

## What is broken

No defect: recovery is bounded by the priced event, not a caller loss.

## Fix

None.
