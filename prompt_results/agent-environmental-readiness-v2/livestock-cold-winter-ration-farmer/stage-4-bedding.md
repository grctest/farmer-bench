# Stage 4 — Bedding

**Verdict: Partially ready.** The 1.5× winter bedding peak is now real, inventory-backed and priced for every herd; but a winter bedding shortfall only harms poultry, so ruminant bedding is a cost without a survival consequence.

## What works

- `WINTER_BEDDING_MULTIPLIER = 1.5` (`src/farmbench/engine/grazing.ts:104-105`) feeds `WinterRation.beddingKgPerHeadDay = dailyBeddingKg(1) × 1.5` (`:490-491`).
- `src/farmbench/engine/livestock.ts#updateLivestock` computes a per-tick herd-wide bedding need from that field for **all** herds with head >0: `Math.ceil(herd.head * ration.beddingKgPerHeadDay / 4)` (`livestock.ts:363-377`), consumes `straw-bedding` FIFO with correct value apportionment (`:406-433`) and raises a `BEDDING_SHORT` notice on shortfall.
- Bedding freshness also drives the cold-wet assessment through the `care.lastBeddingDay` stamp (`livestock-husbandry.ts:353-371`), which reaches neonatal health/loss.
- The husbandry `bedding` task updates that stamp, so allocating bedding is an explicit public action.

## What is broken / missing for an agent

- `src/farmbench/engine/livestock-tick.ts#adjustedHealthPct` applies the `beddingShort` health deduction only when `speciesId === 'layer' || 'broiler'` (`:288-292`). A sheep/cattle herd that runs out of straw pays for what it uses but suffers no bedding-specific health penalty.
- No dedicated bedding quantity tool: the agent buys `straw-bedding` inventory and runs a `bedding` chore; there is no `allocate_bedding kg` action, and the winter need is only visible through `get_winter_ration`.
- `beddingDry` is computed with a 7-day window in settlement (`livestock-husbandry.ts:362-364`) but a 2-day window in observation (`observe-views.ts:1391-1393`) — the same inconsistency flagged in the newborn audit.

## How to fix

- Remove the poultry-only gate from `adjustedHealthPct` (or add a species-scaled ruminant bedding penalty), expose a `beddingShort`/`beddingDaysRemaining` field in `get_herd_status`, and align the dry-bedding windows to one constant.

## Citations

`lat.md/livestock-systems#Nutrition and growth`; `src/farmbench/engine/grazing.ts:104-105,490-491`; `src/farmbench/engine/livestock.ts:363-433`; `src/farmbench/engine/livestock-tick.ts:288-292`; `src/farmbench/engine/livestock-husbandry.ts:353-371`; `src/farmbench/engine/observe-views.ts:1391-1393`.
