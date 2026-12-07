# Stage 4 — Bounded recovery

Is the indemnity capped by the priced event magnitude rather than a caller loss figure?

**Result: partial.**

## Probe

- Command (not executed): `bun run farmbench -- --seed 42 --scenario standard --days 365`
- Fixed seed: 42. Ledger delta: not measured.

## Evidence matrix

| Claim | Source symbol | file:line | Evidence class |
| --- | --- | --- | --- |
| Caller `lossCents` is only a hint, clamped to documented loss | `resolveNonCropLoss` | src/farmbench/engine/non-crop-insurance.ts:668-698 | source-verified |
| Event loss = exposure × min(1, magnitude) × compound | `eventLossCents` | src/farmbench/engine/events-breadth.ts:128-149 | source-verified |
| Event magnitude is band-bounded and ceiling-capped | `eventMagnitude` | src/farmbench/engine/events-breadth.ts:56-77 | source-verified |
| Incident loss is bounded by elapsed days, asset value, sum insured | `deriveNonCropLossCents` incident branch | src/farmbench/engine/non-crop-insurance.ts:608-633 | source-verified |
| With no incident/event, the insured asset's book value is treated as the loss | `deriveNonCropLossCents` asset fallback | src/farmbench/engine/non-crop-insurance.ts:659-664 | source-verified |
| Payout capped by carried and sum insured | `claimPayoutCents` | src/farmbench/engine/non-crop-insurance.ts:138-150 | source-verified |

## Trace notes

For the incident and event paths, recovery is bounded by real recorded evidence and the event's priced magnitude, and the caller hint cannot exceed it. But when neither an incident nor an event is supplied, the fallback reports `min(asset value, sum insured)` as the loss simply because the asset exists, so an undamaged asset yields a payable indemnity. That bypasses the "bounded by priced event magnitude" requirement. See F68-1.
