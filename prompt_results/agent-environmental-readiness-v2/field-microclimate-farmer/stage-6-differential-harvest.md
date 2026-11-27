# Stage 6 — Differential harvest

**Question:** can the agent sequence fields differently and see yield and moisture settle accordingly?

## Source-verified mechanics

- `get_field_harvest_outlook` (`src/farmbench/tools/registry/quotes.ts:1023-1080`) publishes a seven-day moisture estimate per field with `enablingTool: 'get_field_microclimate'`, derived from the profile and generated weather — the agent's sequencing input.
- `harvest_field` / work-order harvest creation settles through `src/farmbench/engine/crop-completion.ts`: it resolves `fieldMicroclimate?.drydownRatePctPerDay` (`:1592-1603`), computes `harvestMoisturePct`, adds the excess-N moisture overlay (`:1604-1617`), and prices `moistureCoupledHarvestLossPct` (`:1635-1639`).
- Per-stage `fieldWeather` differences from stage 2/3 feed GDD and crop quality (`agronomy.ts:880-890`, `agronomy-field-weather.ts:94-104`), so sequencing fields on different days changes accumulated thermal time and local conditions.
- `workWindowGate` is per-operation and per-field trafficability for spray/harvest work orders (`registry-work-orders.ts:416-436`), so a field blocked by frost/saturation can be skipped while another is harvested.

## Gaps / broken

- Only the starting field `F-001` carries a profile by default (`scenario.ts:508`); to sequence two fields with different microclimates the agent must pay for `set_field_microclimate` on the second field first.
- `frostHarvestGate` remains "helper only" (`weather.ts:1195-1250`), so a frost pocket does not by itself require an explicit harvest override.

**Verdict:** works once profiles exist; the default farm has one profiled field. **Runtime-probed: none.**
