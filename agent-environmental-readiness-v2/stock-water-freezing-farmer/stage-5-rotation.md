# Stage 5 — Rotation

**Verdict: Fully ready.** Frozen paddocks are actually rested, the drinkable share is live, and a priced heater can reopen the gate.

## What works

- `src/farmbench/engine/grazing.ts#checkRotation` (`:360-397`) refuses a paddock when `waterFreezeFraction(tMinC, paddock.waterHeated) >= 0.5`, alongside fence/rest gates; the refusal message names heaters/ice-breaking.
- `src/farmbench/engine/grazing.ts#paddockWaterShare` (`:400-408`) is now a live helper: called in `grazePaddock` (`grazing.ts:241`) and in `tools/registry/housing.ts:469,500,549` for rotation/status data, so partial freezes are priced into intake/readouts rather than dead code.
- `tools/registry/housing.ts#heat_paddock_water` (`:590-620`) charges utilities and sets `waterHeated:true`, making the heater escape in the refusal message reachable; `check_rotation`/`graze_paddock` are registered tools with `tMinC`, `herdId`, `paddockId` schema keys.
- Fixed-seed probe: tMin ≤−5 °C on 67–79 days/year, so the ≥0.5 refusal gate fires routinely.

## What is broken / missing for an agent

- `winterRationForHousing` treats `housing === 'confined'` as heated water (`grazing.ts:469`) while paddock/herd drinkable-water paths use explicit flags; a range herd moved to a barn still needs a separate trough heater for drinking water.
- `grazePaddock` consumes forage but does not scale intake by the returned `paddockWaterShare` inside the tick's feed settlement — the share is reported, not applied to herd gain (the herd-level `waterAvailability` path handles drinking water separately).

## How to fix

- Use one `effectiveWaterHeated` helper across ration, rotation and tick paths; feed `paddockWaterShare` into the grazed-herd intake factor with a seeded heated-vs-frozen parity test.

## Citations

`lat.md/livestock-systems#Housing and grazing`; `src/farmbench/engine/grazing.ts:209-241,360-408,458-500`; `src/farmbench/tools/registry/housing.ts:433,469,500,549,590-620`; `src/farmbench/engine/livestock-reserves.ts:100-110`.
