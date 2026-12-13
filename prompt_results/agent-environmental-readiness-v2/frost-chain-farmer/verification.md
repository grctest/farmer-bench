# Verification

- **source-verified:** `engine/timing-curves.ts#frostKillFactor`, `engine/crop-kill-gates.ts` (`frostKillGate`, `hardinessThresholdC`, kill precedence), `engine/agronomy.ts` (guarded-night read, thermal product, buffer), `engine/weather.ts` (`frostHarvestGate`, private tender list, parity assertion), `engine/water-rights.ts` (`FROST_CROP_HARDINESS_C`, `FROST_TENDER_CROPS`, `PLANTING_FROST_HARDINESS_C`, `frostPlantingGate`, `frostProtectionEligibility`, `frostProtectionOutcome`, `frostGuardActiveOn`, `cropDayOrdinal`), `engine/water-operations.ts` (`armFrostProtection`, `MAX_FROST_ARMS_PER_NIGHT`, `advanceWaterOpsNight`, `frostHarvestGateForField`), `engine/protected-cultivation.ts#frostBufferC`, `engine/state/invariants-extra.ts#assertWaterOpsState` and its hub call, `engine/systems.ts` system order, `tools/registry/water-operations.ts`, `tools/registry-work-order-planting.ts`, `tools/registry-work-order-harvest.ts`, `tools/registry-work-orders.ts`, `tools/registry/info-advice.ts`, `engine/crop-completion-harvest.ts` (frost risk settlement).
- **committed-artifact:** `runner/lifecycle-drivers-environmental.ts` frost lenses.
- **not re-probed:** no app, dispatcher, tests or provider; no 365-day season. Whether a fixed seed actually frosts a given field, and the profit effect, were not measured.

Prompt notes re-checked:
- `MAX_FROST_ARMS_PER_NIGHT` exists (4) - the per-night cap is real.
- The shared hardiness table is exported - but the kill path still has its own switch (FC-04).
- The caveat "both harvest tool call sites still call `frostHarvestGate` without it" is **stale** in this tree: both main harvest call sites pass `protectedBufferC: frostBufferC(field)`. What remains true is that `frostHarvestGateForField` has no caller, so the perennial-block fallback and parity assertion never run, and the private tender list still ignores nine tender crops.
