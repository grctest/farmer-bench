# Stage 4 - Penalty band

Question: check that a score below 50 applies a real penalty at settlement, not just a label.

## Evidence chain

- Curve: `src/farmbench/engine/livestock-welfare.ts#welfarePremiumMultiplier` (`livestock-welfare.ts:79-84`) below `WELFARE_MINIMUM_STANDARD` returns `0.9 + (score/50)*0.1`, i.e. 0.9 at score 0 and 0.998 at score 49.
- Applied at product sale through `settlementStageMultiplier` (`registry-livestock-sales.ts:1236-1241`).
- Applied at processor delivery through `processorTransportSettlement.payoutMultiplier` (`livestock-processing.ts:1136-1141`) and the scheduled payout (`markets.ts:1798-1805`).
- The processor additionally rejects the load outright below 50 (`livestock-processing.ts:973-975`; `registry-livestock-depth.ts:604-616`).

## What works

The penalty is a real multiplier on cash, not a label, and it compounds with transport and processor standing terms. Below 50 the processor path rejects entirely.

## What is broken or missing

- **The penalty is nearly flat just below the floor.** At 49 the haircut is 0.2%; the full 10% is only approached at 0. The floor crossing is therefore a cliff (reject) at processors and almost free at product outlets, which is inconsistent: the same score can be accepted at 49.9 by a product buyer at ~full price while a processor refuses it.
- No observation shows the penalty dollars separately from the premium curve; `premiumMultiplier` below 50 is < 1, but the agent must notice.

## Agent impact

An agent at 49 can still sell product near full price but cannot deliver to a processor; the boundary is sharper than the smooth curve suggests.

## Fix

- Make the sub-floor curve meaningfully punitive (e.g. linear from 0.75 at 0 to 0.95 at 50) or document the shallow ramp as intentional.
- Publish `penaltyPct` beside `premiumMultiplier` in the welfare report and processor response.
