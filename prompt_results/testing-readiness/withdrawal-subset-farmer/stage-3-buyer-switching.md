# Stage 3 - buyer switching

Scenario: an agent switches buyer or channel to reset a withdrawal or residue
obligation.
Runtime: **not re-probed** (source-only audit).

## Read first

- `lat.md/compliance-trade.md#Food safety` - honey is re-checked at sale time
  so bottling or switching cannot escape a later treatment.
- `lat.md/marketing-channels.md#Direct channels`.

## Source chain

- Withdrawal lives on the herd (`herd.treatments`,
  `individuals[].withdrawalUntil*`), not on a buyer record:
  `src/farmbench/engine/livestock-health.ts:175-245`.
- Honey holds live on apiary state (`honeyWithdrawalUntilTick`,
  `chemicalResidueViolation`) and are checked globally:
  `apiarySaleBlocked` (`src/farmbench/engine/food-safety.ts:1008-1023`) is called
  by `sell_product` (`markets.ts:977`), `sell_direct`
  (`market-channels.ts:961`), neighbour trade (`community.ts:400`) and
  `honeyTradeBlocked` (`registry-apiary-harvest.ts:36`).
- Residue draws are keyed on the stable `productId:lotId` coordinate and
  persisted on the lot, so a retry at another outlet reads the same result
  (`markets.ts:1015-1019`; `lat.md/scoring.md#Settlement trust boundaries`).
- Buyer identity only changes standing/capacity, read through
  `getBuyerStanding` (`buyer-standing.ts:104`), never the hold.

## Observed outcome (from source)

- Switching from spot to direct, elevator or processor keeps the withdrawal
  block and the persisted residue result.
- A suspended honey buyer band caps volume/premium but does not clear a hold.

## Classification

**Held.**
