# Stage 5 — Forced liquidation

Question: trace `FORCED_LIQUIDATION_HAIRCUTS` and `forcedLiquidationNav`; are haircuts applied to
real proceeds?

## What works

- **source-verified** `FORCED_LIQUIDATION_HAIRCUTS` is a closed table keyed by asset bucket
  (`src/farmbench/engine/scoring.ts:1052-1080`): inventory 0.85, machinery 0.75, structures 0.5,
  land 0.9, livestock/apiary/growing/perennial 0.85, receivables/prepaid/coop/margin/landEnterprise/
  leaseRent 1, automation 0.6, sensors 0.5, waterRights 0.7, ecosystem 0.5,
  environmentalQuality 0 and certification 0.
- **source-verified** `forcedLiquidationNav` = `navCore(state, FORCED_LIQUIDATION_HAIRCUTS, ...)`
  (`scoring.ts:1240-1246`), and `navCore` is the same `collectRawSums` + `assembleNav` fold as the
  holding mark (`:1017-1025`).
- **source-verified** Haircuts apply once per summed bucket with a single rounding
  (`assembleNav`, `scoring.ts:878-889`), so lot/machine splits cannot shift the result.
- **source-verified** `SCORING_POLICY_HASH` includes both haircut tables, so a policy edit changes
  provenance (`scoring.ts:1108-1126`).

## What is broken

- **source-verified** The factors are policy constants, not estimates of any sale path. Machinery
  auctions realize `auctionRealisedGrossCents` from book value, condition and seeded noise minus a
  3% commission (`src/farmbench/engine/machinery.ts:1804`, `:1938-1996`), which need not equal 75% of
  `resaleValueCents`; structures sell through their own path at a different basis. The table is internally consistent but not derived from realized prices.

Fix: calibrate each factor from the corresponding outlet's realized-price distribution, or state in the breakdown that these are policy assumptions.
