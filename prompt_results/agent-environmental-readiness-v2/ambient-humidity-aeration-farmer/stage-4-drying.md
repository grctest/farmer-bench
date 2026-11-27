# Stage 4 — Drying

**Verdict: Works.** The agent can burn fuel to hit a target moisture; drying mutates moisture/quantity/grade and posts cost, with a real fuel gate.

**Design intent.** `lat.md/crops.md` expects drying to be a priced decision, not free.

**Source-verified trace (S).**
- `drying.ts#estimateDrying` (`:132-190`) computes hours from `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR = 500` (`:55`), `MAX_DRYER_BUSHELS_PER_CALL = 5000` (`:62`) and `dryerBatchFuelGallons` (`:538-560`) with `DRYER_FUEL_GALLONS_PER_BU_PER_POINT` (`:71`).
- `dryGrainLot` (`:436-493`) applies the estimate to a lot; `planDryerBatch` (`:590`) and `registry/storage.ts` dry-batch dispatch (`:707`, `:790-935`) cap throughput, debit `storage` and credit `cash` for drying cost, separately post `dryerFuelLedgerLines(fuelCostCents)` (`:891-898`), and refuse `NO_DRYER_FUEL` with `enablingTool:'refuel_generator'` when persisted `fuelGallonsAvailable` is short (`:843-856`).
- Forged dryer args are ignored; result reports `dryingTempSource:'persisted_dryer_state'` and `ignoredArgs` (`:817-825`, `:824`).

**Runtime probe (R).** Not run for stateful drying (requires `bun`/fixture); formula constants read from source. Heat-damage helper was probed (stage 5).

**What works / gaps.** Real fuel and cash settlement, capacity and fuel gates, and anti-forgery. Gap: `NO_DRYER_FUEL` only applies when a persisted dryer exists; without one, `fuelCostCents = 0` (`:859`) so a no-dryer farm gets a free dry-down — a possible economy seam worth noting.

**Fix.** If dryers are meant to be required, return `NO_DRYER` when `persistedDryer === undefined` instead of treating fuel as free (`tools/registry/storage.ts#dryBatch`, around `:859`).
