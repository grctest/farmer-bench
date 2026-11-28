# Stage 6 — Related controls

## Contract

Trace `claimPayoutCents` and `settleEnergyContracts` as comparators.

## Implementation and live-caller chain

`non-crop-insurance.ts#claimPayoutCents:118` is called from `tools/registry/insurance.ts:795,1106`; `diversified-enterprises.ts#settleEnergyContracts:754` is called from `tools/registry/diversification.ts:224`. Both return `ALREADY_SETTLED` in their engines (`diversified-enterprises.ts:772,1013`).

## Evidence

- **source-verified:** live caller chains.

## Verdict

**Works.** Comparators are live; not the lens seam.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
