# Stage 3 — Blowout

The pivotal question for this persona: does a storm blowout actually reduce drainage capacity? **Yes — the mutation is real, but almost the entire payoff is inert.** `applyTileBlowout` sets `tileBlowout`, degrades condition and cuts effective capacity to 15%; a `TILE_BLOWOUT` notice and repair work order are produced. Yet the only live consumer of that capacity loss is field reopening (trafficability), because the waterlogging yield factor is permanently neutral. No sediment or quality damage is applied.

## What works

- The nightly blowout block in `createAgronomySystem` (`src/farmbench/engine/agronomy.ts:570-644`) is genuine wiring, not a helper stub: gate (`:571-575`), `repairPending` de-duplication (`:576-583`), probability (`:584-590`), seeded roll (`:591-598`), `applyTileBlowout` (`:600-601`), notice (`:602-615`) and auto repair order (`:616-641`). The field's `drainage` is written back at `:853`. `tests/unit/engine/c2-wiring.test.ts:62-127` exercises this path through `runTick(state, [createAgronomySystem(10)], …)` and asserts `tileBlowout === true`, a `repair_tile` order, the `TILE_BLOWOUT` notice, cash debit and a `Repair tile` ledger memo. [[lat.md/simulation#Tick ordering]]
- `applyTileBlowout` (`src/farmbench/engine/tile-drainage.ts:400-415`) really mutates the record: `tileBlowout: true`, `outletBlocked: false`, `tileCondition × 0.6`, and returns a positive `tileBlowoutRepairCostCents` (8% of install, `:390-397`). For a 40-acre field at $950/acre the bill is $3,040.
- Capacity loss is quantified: `effectiveDrainageCoefficientMmPerDay` (`:117-133`) multiplies the 12 mm/day design coefficient by condition and a `0.15` blowout factor (and `0.25` for a blocked outlet), so a fresh blowout drops a 40-acre field from 12 to `12 × 0.6 × 0.15 = 1.08 mm/day` — a 91% loss.
- That capacity feeds a live mechanic: `tileReopensField` (`tile-drainage.ts:233-260`) is called in the trafficability pass (`agronomy.ts:789-799`) and decides whether a saturated field reopens for work; with a blown run the 1.08 mm/day threshold is far harder to clear, so blowouts really do cost field-work days. [[lat.md/land-water#Drainage]]
- `tileBlowoutProbability` (`:295-340`) is a real helper with age/condition/outlet/rain/slope inputs; it is correctly reached through `stormTileBlowoutProbability` (`:367`).

## What is broken or missing for an AI agent

- **F-02 — the yield consequence is a no-op.** The `physicalQuality` fold calls `drainedWaterloggingFactor(cropNutrients.soil.saturation, field.drainage)` (`agronomy.ts:972-982`). That helper (`tile-drainage.ts:152-178`) only returns less than 1 above a water-filled-pore-space of 0.85; but `soil.saturation` is a per-texture constant of 0.415–0.51 (`src/farmbench/engine/soil.ts:89-127,198`) that `updateSoilWithFlux` never recomputes (`:345-430,385`). Every call therefore returns exactly 1, so neither tile installation benefits nor blowouts damage yield. [[lat.md/crops#Soil]]
- **F-03 — no erosion/sediment/quality damage on blowout.** The blowout block writes only `tileBlowout`, condition, a notice and a repair order; it does not call `waterwaySedimentLossKgHa`, reduce `waterwayCondition`, post a yield/quality debit, or reduce standing crop. `waterwaySedimentLossKgHa` (`tile-drainage.ts:445-463`) has **no caller anywhere** in `src/` or `tests/`.
- **Dead capacity helpers.** `dailyTileDrainageMm` (`:136-145`), `waterwayConveyanceShare` (`:209-213`), `drainageTrafficabilityGain` (`:216-226`), `decayTileCondition` (`:429-442`), `wetSpotPondingDays` (`:181-203`), `tileAnnualMaintenanceCents` (`:466-470`) and `waterwayAnnualMaintenanceCents` (`:473-477`) have no production callers; `scripts/unused-exports-baseline.json:183-189` tracks several of them. Condition never decays with age in a season.
- **No blowout state in the compact observation** (see [stage 1](stage-1-orientation.md)): an agent that does not call `get_field_status` sees only a bare notice.

## How to fix

1. Feed a dynamic water-filled pore space to `drainedWaterloggingFactor` in `agronomy.ts:975-982` — e.g. `soil.waterMm / (soil.saturation * 1000)` or the fraction already used by `isTrafficable` (`soil.ts:448-456`) — so a blowout measurably lowers crop quality/yield and tile repair restores it.
2. In the blowout branch (`agronomy.ts:599-642`), call `waterwaySedimentLossKgHa` from live rain/slope/waterway state, debit `waterwayCondition`, persist a `sedimentLossKgHa` reconciliation and surface it in the notice and observation.
3. Route the field's daily water balance through `dailyTileDrainageMm` (or retire it) so the quantified 1.08 mm/day capacity has a second, agronomic consequence beyond `tileReopensField`; wire `decayTileCondition` into the annual roll if tile aging is intended.

## Evidence

Source-verified: `agronomy.ts:570-644,789-799,851-889,972-1019`; `tile-drainage.ts:117-133,136-145,152-178,181-226,233-260,295-340,390-442,445-477`; `soil.ts:89-127,198,345-430,448-456`; `yield.ts:255-264`; `tests/unit/engine/c2-wiring.test.ts:62-127`; `scripts/unused-exports-baseline.json:183-189`. Runtime seeded probe unavailable (environment EIO), see folder README.
