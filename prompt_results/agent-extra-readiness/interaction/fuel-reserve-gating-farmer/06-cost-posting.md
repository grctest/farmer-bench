# Stage 6 — Cost posting

Persona step: identify what `runScheduler` posts and from what formula — tank delta/price vs flat hourly.

## Source-verified

`src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts:1691-1768` is called from the scheduler dispatch/completion path. It computes:
- `fuelMultiplier` from `supplyShockPriceMultiplier(state.supplyShocks?.records, 'fuel','diesel')` (1698–1702);
- for a machine in the on-board fuel regime (`machine.fuelTankL !== undefined`) with burn > 0: `fuelConsumptionPosting(burnLitres, DIESEL_PRICE_CENTS_PER_L * fuelMultiplier)` (1707–1713) — i.e. a **litre-based charge at the base 120¢/L**, not the delivered price, bulk discount or pump premium;
- for non-regime machines: `burnLitres * deliveredFuelPriceCentsPerL(burnLitres) * fuelMultiplier` (1714–1722), which does include delivery fee and bulk tier;
- wear cents = `round(wearHoursValue * 100)` (1723);
- entries debit `fuel` and `repairs`, credit `cash` (or `inventory` for the regime fuel leg, 1725–1761); zero burn posts no fuel money (1762).

`lat.md/scheduler.md#Scheduling loop` says `createSchedulerSystem` "posts fuel and wear ledger costs"; `lat.md/machinery-labor.md#Fuel and logistics` promises bulk discounts and a delivered-price basis.

## What works / what is broken

- **Works**: cost is tied to litres burned (not a flat hourly charge), and wear is separate; a zero-litre implement pass does not mint a 1¢ fuel charge.
- **Broken**: the regime branch ignores the delivered price actually paid at `refuel` (pump 140¢/L in the probe; yard deliveries with 2–5% bulk discount, 15¢/L fee). Careful bulk buying lowers refuel cash but does not lower the per-litre burn posting, so the economy lever is half-cosmetic.
- **Fix**: add the resolved diesel quote to the machine's fuel regime when `refuel` fills it (e.g. `fuelPriceCentsPerL` on the machine), and have `postWorkOrderCosts` pass that stored quote into `fuelConsumptionPosting` instead of `DIESEL_PRICE_CENTS_PER_L`. Keep the shock multiplier and non-regime fallback unchanged so standard hashes outside the fuel regime are unaffected.
