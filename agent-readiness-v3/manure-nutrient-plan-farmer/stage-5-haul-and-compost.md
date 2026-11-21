# Stage 5 - Haul and compost

## Intended behavior

Surplus manure is exported at freight rates and finished compost is routed back onto fields through the soil-amendment path ([environmental-systems#Manure storage and valorization](../../lat.md/environmental-systems.md), [crops#Soil amendments and biologicals](../../lat.md/crops.md)). Named symbols: `haulManure`, `applyFinishedCompost`, `applySoilAmendment`.

## What works now (seed-1 verified)

- `manage_manure action=haul` and `action=sell` call `haulManure` (`manure-storage.ts:329-420`). A 500 kg / 25 km haul returned `OK` with `HAUL-0-4-0`, debited freight, drew down facility level, and appended a haul record. Freight uses the shared `freightCostCents(distanceKm, loads)` helper (`:356`, `elevator.ts:58-67`) and `MANURE_KG_PER_LOAD` derived from `TRUCK_PAYLOAD_LB` (`:38-39`). `sell` additionally mints a `manure` inventory lot.
- `manage_manure action=apply` calls `applyFinishedCompost` (`:512-563`), which requires `windrow.cured`, verifies the field, calls `applySoilAmendment(state, fieldId, 'compost', clock)`, then adds `calculateManureNutrients` N/P/K to field soil via `applyNutrients`. Probe: applying a cured windrow wrote an `AM-0-75-1` compost amendment record (persistence 365 days) and raised field N by `+0.0424 kg/ha`; the windrow was consumed.
- The amendment's real downstream effects exist: `amendmentUptakeFactor` multiplies crop quality, `amendmentWaterFactor` prices water holding, and `amendmentNitrogenCredit` reports slow-release N (`soil-amendments.ts:162-204`).
- `sell_bulk_lot` (`manure.ts:634-641`) resells a minted `manure` kg lot at the catalog base price (2 c/kg, `products/livestock.json:179-184`) and ignores caller price overrides.

## What is broken / missing now

**Export is mispriced and usually uneconomical (F7).** `haulManure` sets `revenueCents = sell ? Math.round(kg * 1.2) : 0` (`manure-storage.ts:357`), a flat 1.2 c/kg that diverges from the catalog's 2 c/kg for the same `manure` product. Meanwhile freight is `PROVISIONAL_FREIGHT_CENTS_PER_KM = 185` c/km/load (`elevator.ts:32`) and one load is ~22,680 kg, so even a single short haul costs 185 c/km while 500 kg sells for only 600 c at 1.2 c/kg. Probe: 500 kg at 25 km nets roughly -4,025 c; at 2 km it nets +230 c. Long-distance surplus hauling is a pure loss, and the same lot sold through `sell_bulk_lot` pays more than through `manage_manure sell` (inconsistent double-marketing). Fix: source export price from the catalog `manure` product, calibrate the freight rate for bulk manure, and route both sale paths through one pricing helper.

**Facility registration is free (F3), so storage build-out has no capital tradeoff**; see Stage 3.

**Haul/sell/pile are constrained by current facility level**, which depends on herd survival; without feed the herd dies and surplus dries up (probe: `dailyGenerationKg` fell to 0; `sell`/`pile` then returned `INSUFFICIENT_INVENTORY`). This is a feed-management dependency outside this audit's scope but relevant to a year-long surplus-haul strategy.

## Exact fixes

1. F7: replace the 1.2 c/kg constant in `haulManure` with the catalog price for `manure`, calibrate `PROVISIONAL_FREIGHT_CENTS_PER_KM`, and make `manage_manure sell` and `sell_bulk_lot` share one price path so export value is consistent.
2. F3: price facility registration (Stage 3) so "store vs haul" is a real capital decision.
3. Add a status field showing projected export net (freight minus nutrient value) so the agent can decide whether to haul.
