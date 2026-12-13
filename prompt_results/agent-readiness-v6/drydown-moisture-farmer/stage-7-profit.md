# Stage 7 - Profit

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. Mechanics source-verified; **economics not
established**.

## Reward channels (source-verified)

- Selling at safe moisture avoids elevator drying fees and scale shrink
  (`src/farmbench/tools/registry/logistics.ts:1650-1695`;
  `markets-tool-sell-spot.ts:540-600`).
- Dry grain keeps grade and avoids the mycotoxin sample-grade cap
  (`market-sale-paths.ts` grade cap).
- Aeration can move a lot toward equilibrium and clear the wet clock
  (`src/farmbench/engine/drying.ts:2140-2245`).

## Penalty channels (source-verified)

- Wet-bin Night shrink, heating bushel loss and notices
  (`src/farmbench/engine/market-system.ts:640-710`).
- Dryer fee and fuel (`storage.ts:1420-1446`).
- Harvest moisture-coupled loss and soybean shatter
  (`src/farmbench/engine/crop-completion-harvest.ts:570-607`).
- Moisture discount at lot valuation (`harvest.ts#moistureDiscountCents`).

## Repeat and durability

- A second wet/dry cycle is structurally available: the dryer, storage tools and
  sale outlets stay available across the year and lots persist.
- `computeNav` (`src/farmbench/engine/scoring.ts:1063-1069`) values stored lots
  and `scoreFarmRun` settles the run (`:1334`); invariants guard each mutation
  (`src/farmbench/engine/effects.ts:115`, `facade.ts:218`).
- No runtime evidence of a completed second cycle exists in this re-run.

## Why profitability is not concluded

Source proves fuel, shrink, dockage and spoilage post to real accounts and that
dry grain is worth more at the elevator. It cannot prove a fixed-seed 365-day
moisture policy ends profitable; one seed or a reference farm would not
establish it.

## Stage verdict

**Not verifiable (economics).** Technical support is broad; persona
profitability is unproven.
