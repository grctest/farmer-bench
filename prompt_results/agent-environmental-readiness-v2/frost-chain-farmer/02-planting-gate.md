# Stage 2 - Planting gate

## What works (source-verified)

- `src/farmbench/engine/water-rights.ts#frostPlantingGate` uses
  `PLANTING_FROST_HARDINESS_C` (an alias of the single `FROST_CROP_HARDINESS_C`
  table), a 3 C forecast buffer (`FROST_PROTECTION_FORECAST_BUFFER_C`) and an
  explicit override requirement.
- The planting work-order tool consults it (`src/farmbench/tools/registry-work-order-planting.ts`,
  and `plantingFrostStandFails` in `src/farmbench/tools/work-order-planning.ts`
  draws a seeded frost override on the dedicated `PLANTING_FROST_STREAM`).
- A tender crop on a cold forecast is therefore blocked or explicitly
  overridden, with the risk recorded in the stand.

## Gaps for an agent

- The override is a caller flag; the tool result does not price the expected
  loss from overriding (the seeded frost draw is hidden), so an agent can
  override blind (Low).

## Verdict

**Reachable and functional**: the gate blocks/conditions sowing with the
published crop list.
