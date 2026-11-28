# Stage 6 — Cost posting

**Status: PARTIAL.** Real fuel entries post, but the on-board regime ignores the delivered
price. *Evidence: source-verified.*

`scheduler/index.ts#postWorkOrderCosts:1691-1722` posts a `fuel` ledger entry. For an
on-board-tank machine it calls `fuelConsumptionPosting(burnLitres,
DIESEL_PRICE_CENTS_PER_L * fuelMultiplier)` (1707-1713); only non-regime machines use
`burnLitres * deliveredFuelPriceCentsPerL(burnLitres) * fuelMultiplier` (1714-1722).
`lat.md/machinery-labor.md#Fuel and logistics` promises bulk discounts and delivery fees
as operating expense. (committed-artifact + source-verified.)

Gap (MEDIUM): a 5% bulk saving at refuel does not reduce the per-litre burn debit for
on-board machines. **Fix:** stamp `fuelPriceCentsPerL` onto the machine at refuel and pass
it into `fuelConsumptionPosting`, falling back to `DIESEL_PRICE_CENTS_PER_L` for legacy units.
