# Stage 6 — Sediment

The persona accounts for sediment leaving waterways. **The dedicated waterway-sediment mechanic is dead code.** `waterwaySedimentLossKgHa` exists, is parameterised by rain, slope, waterway fraction and waterway condition, but is called by nothing. A generic, much smaller erosion helper is live and does reach yield, yet it is disconnected from drainage, blowouts and waterways entirely.

## What works

- `waterwaySedimentLossKgHa` (`src/farmbench/engine/tile-drainage.ts:445-463`) is a real, validated curve: exposure `1 − fraction × condition`, output `rainMm × slopePct × 2 × exposure` capped at 5,000 kg/ha and rounded. [[lat.md/land-water#Drainage]]
- A generic erosion channel is live: `erosionLossKgHaPerYear` (`src/farmbench/engine/soil.ts:871-885`) is called each tick with slope, `900 + precip×10` annual rain, cover and residue, multiplied by the tillage erosion multiplier (`agronomy.ts:830-837`), written to `field.erosionLossKgHa` (`:870`), and read by `soilMemoryYieldFactor` (`src/farmbench/engine/yield.ts:255-264`, especially the erosion term at `:262`). [[lat.md/crops#Yield and harvest]]
- Waterway condition and fraction are real optional fields on `FieldDrainage` (`tile-drainage.ts:31,42-43`) and can be set at install time through `install_tile` (`src/farmbench/tools/registry/field-work.ts:933-936,994-995`); `manage_water_ops` can block/unblock an outlet, which changes how much water reaches a waterway in principle.

## What is broken or missing for an AI agent

- **F-03 — `waterwaySedimentLossKgHa` has zero callers.** Exhaustive caller traces across `src/` and `tests/` find no production or test reference outside its own definition in `tile-drainage.ts:445-463`. No field record stores a waterway sediment loss, no notice mentions it, no tool exposes it, and it never reaches cash, NAV or yield. It is an advisory-only published helper in the exact sense the persona is designed to detect. [[lat.md/land-water#Drainage]]
- **`waterwayConveyanceShare` (`:209-213`) is also dead**, so the fraction/condition that *would* prevent gullying never affects settlement. A blowout does not degrade `waterwayCondition`; `applyTileBlowout` (`:400-415`) touches only tile fields.
- **The live erosion channel is disconnected and tiny.** `erosionLossKgHaPerYear` ignores `waterwayFraction`, `waterwayCondition`, tile blowout and outlet state; it only sees slope/rain/cover/residue/tillage. Its yield effect is `1 − min(0.15, erosionLossKgHa/20_000)` (`yield.ts:262`), so even 1,000 kg/ha of loss is a 5% factor, and typical values are far smaller. There is no sediment ledger posting, water-quality credit or penalty.
- **No sediment observation.** Neither `FieldObservation` (`src/farmbench/engine/observe.ts:173-190`) nor `buildObservation` (`:672-707`) nor any alert source (`:936-973`) reports erosion or sediment; the erosion value is written to state but not surfaced. [[lat.md/tools#Observations]]
- The provisional waterway annual maintenance cost (`waterwayAnnualMaintenanceCents`, `tile-drainage.ts:473-477`) is also uncalled, so the persona cannot pay to maintain the grassed waterway that the sediment curve depends on.

## How to fix

1. In the agronomy tick after the blowout/soil-water passes (`agronomy.ts:694-837`), call `waterwaySedimentLossKgHa({ rainMm: localWeather.precipMm, slopePct, waterwayFraction, waterwayCondition })` for fields with a drainage seam, persist `waterwaySedimentLossKgHa` on the field and add it to the field's settlement/quality reconciliation.
2. Degrade `waterwayCondition` on a blowout or high-rain event and route `waterwayConveyanceShare` into the erosion calculation so drainage management changes realized soil loss; wire `waterwayAnnualMaintenanceCents` into a priced maintenance action.
3. Add `waterwaySedimentLossKgHa` and `erosionLossKgHa` to `FieldObservation`, a `sedimentAlerts()` source in `buildObservation`, and a ledger/note so sediment has an auditable consequence; add a seeded test showing lower sediment with a maintained waterway.
4. If the team intends sediment to stay advisory, publish that explicitly in [[lat.md/land-water#Drainage]] and remove or gate the helper so audits and agents are not led to treat it as live.

## Evidence

Source-verified: `tile-drainage.ts:31,42-43,209-213,400-415,445-463,473-477`; `agronomy.ts:830-837,870`; `soil.ts:871-885`; `yield.ts:255-264`; `observe.ts:173-190,672-707,936-973`; `field-work.ts:933-936,994-995`; caller traces across `src/` and `tests/` found no reference to `waterwaySedimentLossKgHa`. Runtime probe unavailable (environment EIO), see folder README.
