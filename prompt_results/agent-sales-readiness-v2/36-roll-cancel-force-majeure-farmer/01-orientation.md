# Stage 1 — Orientation

Question: do observation and market reads expose contract state, fee bands and claim evidence
requirements?

## What works

- **source-verified** Open contracts with type, quantity, delivered quantity, status, price and delivery day are persisted in `state.market.contracts` and returned by the marketing status tools (`src/farmbench/tools/registry/markets.ts`, `advanced-systems.ts`).
- **source-verified** `get_force_majeure` reads the filed record and the claim status (`filed`, `zeroTicks`, `windowTicks`, granted/denied detail) from `forceMajeureClaimStatus` (`advanced-systems.ts:1938`).
- **source-verified** The roll/cancel results publish `feeCents`, `priceDeltaCents`, `netCents`, `detail`, `ignoredFeeOverride` and the contract's new terms (`marketing-contracts.ts:1560-1583`, `:1630-1645`).
- **source-verified** `CONTRACT_FEE_BANDS` is a calibrated table with htaLock, htaRoll, htaShortfallCancellation, basisLock, minimumPricePremium and minimumPriceService entries (`src/farmbench/engine/calibrated-finance.ts:39-102`).

## What is missing for an agent

- **source-verified** The fee bands are not surfaced in any tool readout; the agent sees a charged fee but not its allowed band, so it cannot tell an override from the default.
- **source-verified** The roll/cancel tools do not preview the outcome before mutating.

Fix: publish each band alongside the charged fee and add a `dryRun` preview.
