# Stage 4 — Delivery discipline (v4)

## Intended behavior

`prompts/49` §3.4 requires sequential share allocation, hunger/thirst tiers, bunk-space limits and switch penalties to respond to the ration.

## Current state

**Works.** `allocateSequentialShares`, `hungerTierForShare` and `thirstTierForShare` (`src/farmbench/engine/livestock-reserves.ts`) feed the Night reserve pass; bunk crowding, heat intake, phase gaps and switch acidosis multiply into `discipline.gainMultiplier` (`src/farmbench/engine/livestock-husbandry.ts:98-359`, `livestock-tick.ts:843-863`). `rationSwitchPenalty` is reached when ration components change (`src/farmbench/tools/livestock/registry-livestock.ts:375-387`). All controlling args are now in schemas (RF-3 FIXED).

**Broken/missing.** RF-2 means the declared components may not correspond to physically consumed lots; RF-7 residual means bunk/water penalties are partially flat; RF-6 means day-1 reserves are zero so tiers start hungry/thirsty regardless of discipline. Source-verified, runtime tier probe not re-probed.

## Fix

Pair RF-2 physical debits with `allocateSequentialShares` and publish tier/cover warnings in observation (RF-5).

## Verdict

Delivery math is live; its inputs and consequences are still only partly honest and visible.
