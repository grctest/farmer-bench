# 05 — Spoilage and cold-chain breaks (`milkSpoilageShare`)

**Question:** trace `milkSpoilageShare` from a cold-chain break into lost saleable volume and money.

## Verdict

**Live at sale and it does cut cash — but the clock is wrong (days since the herd's last milking, not the lot's age) and the collect-time gate dumps the whole bucket at 5 °C before spoilage can act.**

## Live-caller chain (`source-verified`)

- `src/farmbench/engine/dairy-operations.ts#milkSpoilageShare(tankTempC, hoursUncollected)` (line 648) is called only from `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (line 1413):
  - `tankTempC = milkTankTempC` from `bulkTankObservation` (head-weighted persisted tank temperature);
  - `hoursUncollected = daysUncollected * 24`, where `daysUncollected = max(0, todayOrdinal − max(herd.lastMilkDay/year))` over dairy herds (lines ~1395–1412);
  - `revenueCents = round(revenueCents * (1 - milkSpoilageShareApplied))` (line 1417), after the graded `tankDumpShare` (`revenueCents * (1 - dumpShare)`).
- Cold chain source: `dairy-operations.ts#nextTankTempC` / `#dairyTankTick` drive `herd.tankTempC` on the Night tick (`livestock-tick.ts:1547`), with `TANK_TEMP_SAFE_MAX_C = 4`, `TANK_TEMP_FULL_DUMP_C = 9`; `tankDumpShare` is the same authority used by the sale gate (`dairy-operations.ts`).
- Documented in `lat.md/livestock.md#Dairy and processing` and `lat.md/environmental-systems.md` (heat/cold chain).

## Probe evidence (`runtime-probed`, seed 1)

- Pure: `milkSpoilageShare(6,24)=0.8`, `(6,48)=1`, `(5,24)=0.4`, `(4,24)=0`.
- Cold-chain-break sale (500 lb lot collected day 1, sold day 2 with tank temp 5 °C and no collection in between):
  - `milkSpoilageShare: 0.4`, `tankDumpShare: 0.2`
  - `revenueCents: 4541` (vs clean sale 9542), `netRevenueCents: 4530`, `frictionCents: 11`.
- 2 days uncollected at 6.4 °C → warmth×(48/12)=1.92 → clamped 1.0 → `revenueCents: 0` → `INVALID_SALE` (no sale).
- The full-season probe shows the cold chain being actively managed: 27 collect blocks from `tank_warm`, `coolCount` and `serviceCount` calls, and the `TANK_FULL` capacity gate hitting twice.

## What is broken or missing

1. **`daysUncollected` is herd-clock, not lot-clock.**
   `sellLivestockProduct` computes days from `herd.lastMilkDay`. A 5-day-old milk lot held in inventory while the herd is milked every day gets `daysUncollected = 0` → `spoilageShare 0`, even if the tank sat warm; conversely a fresh lot gets spoilage inherited from when the herd last milked. The lot carries `origin.day/yearIndex` and can carry its stored tank temp; using `max(0, today − lot.origin)` and the lot's stored temperature is the correct basis.
   *Fix:* derive spoilage per sold lot from `lot.origin` + the tank temp history (or persisted lot storage temp), and take the volume-weighted share.

2. **The sale-time spoilage face value is zeroed by `INVALID_SALE` when the share reaches 1.**
   When `revenueCents` falls to 0 the handler returns `INVALID_SALE` rather than recording a zero-proceeds disposal/donation. The milk then stays in inventory (no cash, no loss entry) unless the agent uses an alternate outlet. Review whether a fully spoiled lot should be disposed with a priced write-off, like the Night full-dump `dumpedMilkLossCents` path.

3. **Night full dump is a ledger loss but not a sale-time spoilage.**
   `livestock-tick.ts` posts `dumpedMilkLossCents` when `tankDumpShareValue >= 1`; sale-time `milkSpoilageShare` has no corresponding ledger loss if the sale halts. There is no single "cold-chain break" ledger authority.

4. **Collect-time 4 °C hard gate (`milkAndBlock`) dumps the whole bucket** so a 4–9 °C partial dump never reaches the spoilage share for a live lot (see 07-milk-and-block and F-07). The one advertised graded band only works when the tank is warm at sale but cold at collect.

## Fixes

- Compute spoilage against the lot's own age and storage temperature; do not read the herd's last-milking day.
- Dispose a fully spoiled lot with a priced loss (reuse `dumpedMilkLossCents`) instead of returning `INVALID_SALE` with the stock still in inventory.
- Use `tankDumpShare(tankTempC)` in the collect gate so the 4–9 °C graded band is actually reachable, then apply `milkSpoilageShare` to the retained share.

