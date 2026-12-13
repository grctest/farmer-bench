# Stage 5 - Spoilage: does a cold-chain break reduce saleable volume and money?

## What the loop needs

A warm bulk tank should cost real money: either dumped volume or a reduced check - and the loss should be the one the docs describe.

## Source trace

- Tank temperature evolves every tick: `src/farmbench/engine/dairy-operations.ts#nextTankTempC` (209-250) with ambient leak, cooler failure rise, and cooler removal; persisted per herd (`HerdCoolerState`, 251-262).
- `#tankDumpShare` (642-655): 0 at <=4 C, linear to 1 at >=9 C.
- `#milkSpoilageShare` (722-738): warm-hours spoil share, `warmth * hours/12`, capped 1, zero if <=4 C or no hours.
- Sale (`src/farmbench/tools/livestock/registry-livestock-sales.ts`):
  - 1269-1279: if `dumpShare >= 1` -> `COOLER_FAILURE`, else `revenueCents *= (1 - dumpShare)`;
  - 1280-1300: `daysUncollected` from `herd.lastMilkDay` -> `milkSpoilageShare(tankTempC, days*24)` -> `revenueCents *= (1 - share)`.
  - 1020-1055: `milkAndBlock(..., { tankTempC, sccLimit: 400 })` blocks the sale with `COOLER_FAILURE` whenever `tankTempC > 4` (`tankCoolingOk`, 179-184).
- Collection (`registry-livestock.ts:1683-1743`) blocks and decrements the tank units on the same `milkAndBlock` gate.

## What works

Spoilage is real money when the tank is warm and uncollected: dump share and spoilage share both reduce `revenueCents`, and full warm tanks block the sale. Cooler service, cool-down and capacity are paid mitigations (`manage_dairy` actions).

## What is broken or missing

Two gates disagree (F-18-01): `milkOutletBlock` (911-991) allows the sale for 4 < T < 9 with `payableMultiplier = netMultiplier * (1 - dumpShare)`, but the later `milkAndBlock` hard-blocks the same sale at >4 C. The partial `dumpShare` and `milkSpoilageShare` revenue lines are therefore unreachable for 4 < T < 9 - they can only run at exactly 0. The design documents a graded loss but the handler enforces a binary one.

Also, spoilage is computed from whole days uncollected (`daysUncollected * 24`), so a tank warm for 20 hours but milked today gets zero spoilage (F-18-04).

## Fix

Choose one cold-chain policy: either (a) let warm tanks sell with the graded dump/spoilage discount and keep only the >=9 C hard block, or (b) keep the >4 C block and delete the graded lines (or label them advisory). Track warm-tank hours on the herd so `milkSpoilageShare` reads real hours.
