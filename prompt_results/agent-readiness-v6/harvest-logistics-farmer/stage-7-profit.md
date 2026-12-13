# Stage 7 - Profit

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. Mechanics source-verified; **economics not
established**.

## Reward channels (source-verified)

- Contractor capacity priority rises with standing
  (`contractor-capacity.ts:390-430,499`).
- A booked crew window enables the hand-harvest order to run
  (`registry-work-order-harvest.ts:579-608`).
- Timely contractor bookings settle at Night without forfeiture
  (`coop-system.ts:967-...`).

## Penalty channels (source-verified)

- Crew booking cash (`harvest-logistics.ts:161-173`) plus a second labour charge
  at completion (`crop-completion.ts:1629-1646`).
- Cancellation forfeiture 25% (`contractor-capacity.ts:472-487`).
- Expired/missed bookings forfeit and lose standing
  (`coop-system.ts:1000-1080`).
- Cart starvation only alerts - it neither saves nor costs yield
  (`harvest-logistics.ts:226-241`).
- Straw fate has no economic consequence (`stage 5`).

## Repeat and durability

- A second season is structurally available; records persist in
  `extendedSystems.harvestLogistics` (and the year-less crew record then causes
  the H33-R3 overlap/gate drift).
- `computeNav` (`src/farmbench/engine/scoring.ts:1063-1069`) and `scoreFarmRun`
  (`:1334`) settle the run; `assertHarvestLogisticsState`
  (`invariants-extra.ts:1077`) guards records.
- No runtime evidence of a completed second cycle exists in this re-run.

## Why profitability is not concluded

Source proves the cost channels are real; it cannot prove a 365-day
coordination policy earns positive returns. Two of the three coordination
levers (carts, straw) have no economic effect at all, which narrows the
persona's edge to crew/contractor timing. Seed-1 or reference-farm profit would
not establish this persona.

## Stage verdict

**Not verifiable (economics).** Technical support is partial; persona
profitability is unproven.
