# Stage 4 — Harvest-grade gate

Does frost before harvest downgrade grade and price through a real gate at
settlement?

## What works

- `frostHarvestGate` (`weather.ts:1414`) returns `gated`, `requiresOverride`,
  `qualityRisk` (0.4 severe / 0.15 moderate) and warnings for tender crops when
  the effective forecast is ≤2 °C. The protected buffer is added to the
  forecast (`weather.ts:1432`).
- Harvest tools enforce it: when `requiresOverride`, the booking is refused with
  the forecast, quality risk and warnings; when overridden, the effect records
  `frostOverride: true` and `frostQualityRisk` (`registry-work-order-harvest.ts:537-623`).
- The parity assertion `assertFrostHarvestGateParity` (`weather.ts:1471`) exists
  to keep the field delegate and the canonical gate identical.

## What is broken or missing for an AI agent

- **The live call sites bypass the parity-pinned delegate.** The harvest tools
  call `frostHarvestGate(...)` directly (`registry-work-order-harvest.ts:537`,
  `:878`) and `registry-work-orders.ts:682`, supplying the buffer themselves,
  rather than calling `frostHarvestGateForField`. The parity guarantee is
  therefore never exercised on the path that matters.
- **Regional forecast again.** The harvest forecast comes from the seeded daily
  weather, not the field-local frost floor (`registry-work-order-harvest.ts:517-523`).
- **Whether `frostQualityRisk` reaches price is unverified here.** The risk is
  stamped on the work-order effect; a static read did not confirm every
  settlement consumer prices it. If it is only recorded, the gate is a soft
  warning. [Enhancement pass: RESOLVED - `frostQualityRisk` is read at
  `crop-completion-harvest.ts:1187-1191`, multiplies `settledValueFactor`
  (`:1254-1266`) and the lot price (`:1358`); see FR-06.]
- **Perennial blocks may not be gated at the tool.** `frostHarvestGateForField`
  handles `perennialBlock`, but the direct call sites pass `cropId` from the
  annual stand, so a block-only field could slip past.

## Fix

1. Replace the direct calls with `frostHarvestGateForField(field, forecast, override)`.
2. Use field-local frost temperature.
3. Trace `frostQualityRisk` to the grade/price settlement and add a test that an
   overridden frost harvest lowers realised price.
