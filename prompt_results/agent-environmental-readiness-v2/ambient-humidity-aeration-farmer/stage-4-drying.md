# Stage 4 — Drying

**Verdict: works, with one fuel-accounting seam.** The agent can burn fuel to hit a target moisture; drying mutates moisture/quantity/grade and posts cost, with a real fuel gate when a dryer exists. **[source-verified]**

**Design intent.** `lat.md/crops.md` expects drying to be a priced decision, not free.

**Current source trace.**
- `drying.ts#estimateDrying` (132+) uses provisional capacity/cost constants and `#dryerBatchFuelGallons` (538); `#dryGrainLot` (~436-493) applies the estimate to a lot.
- `tools/registry/storage.ts#dryBatch` (~790-935) caps throughput, debits `storage` and credits `cash` for drying cost, posts separate fuel ledger lines, and refuses `NO_DRYER_FUEL` with `enablingTool:'refuel_generator'` when persisted `fuelGallonsAvailable` is short (~843-856).
- Forged dryer args are ignored; results report `dryingTempSource:'persisted_dryer_state'` and `ignoredArgs` (~817-825). `heatDamageShare` is read at ~92/731/818/929/965.

**Runtime probe.** Not run for stateful drying (needs a `FarmState` fixture and `bun`); constants read from source. **[source-verified]**

**What works / gaps.** Real fuel and cash settlement, capacity and fuel gates, anti-forgery. Gap: at `tools/registry/storage.ts` (~756, ~859) `fuelCostCents = persistedDryer === undefined ? 0 : dryerFuelCostCents(fuelGallons)`, so a farm with no persisted dryer dries at zero fuel cost and has no effective air temperature for heat damage. **[source-verified]**

**Fix (Low).** Return `NO_DRYER` with an enabling tool (`build_dryer`/equivalent) or supply an engine-owned default dryer profile in `dryBatch`.
