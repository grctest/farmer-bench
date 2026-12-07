# Stage 5 — Forecast arming

Can the agent arm protection ahead of a cold night, and does the night advance
consume it correctly?

## What works

- `armFrostProtection` (`water-operations.ts:322`) buys a night guard for
  `FROST_PROTECTION_COST_CENTS` (18,000 c), validating field, target day and
  cash, and de-duplicating per field/night (`ALREADY_CONTAINED`).
- The tool wrapper checks eligibility first (`frostProtectionEligibility`,
  `registry/water-operations.ts:129-142`), so a non-tender or no-frost request is
  refused before spending.
- `advanceWaterOpsNight` (`water-operations.ts:417`) resolves due arms on the
  night pass (called from `labor-system.ts:512`), stamps
  `frostGuardOrdinal`/`frostGuardSurvivalFactor` on the field and emits a
  `FROST_PROTECTION_RESULT` notice. Agronomy then consumes the guard the next
  day (`agronomy.ts:1824-1841`).
- Re-resolving cannot overwrite a stronger existing guard
  (`activeGuards` / `activeFactor >= survivalFactor` check).

## What is broken or missing for an AI agent

- **Resolution uses regional weather, not the field.** `weatherFor(arm)` is
  `dailyWeather(seed, targetDay)` (`water-operations.ts:438-439`), so a frost
  pocket field and a sheltered field get the same outcome, and the
  `forecastMinC` the agent armed against is ignored at resolution.
- **The engine function has no eligibility guard.** `armFrostProtection` itself
  does not check tender crop or forecast frost; only the tool wrapper does. Any
  direct caller of the exported engine function (it is on the public engine
  surface) can spend 18,000 c on a guard that resolves `protectedCrop: true`
  when `cropId` is `undefined` (`water-operations.ts:442-449`).
- **Outcome is capped below 1.** `frostProtectionOutcome`
  (`water-rights.ts:1335`) returns `min(1, 0.5 + lift)` = 0.85 (freezing) or 0.7
  (mild), never full survival, regardless of how mild the night is.
- **Double benefit.** The guard both adds `FROST_GUARD_BUFFER_C = 3` to the kill
  threshold (`agronomy.ts:1848`) and applies a survival multiplier
  (`agronomy.ts:1824-1841`), so the effective benefit is larger than the single
  published outcome suggests and is hard for an agent to reason about.

## Fix

1. Resolve against field-local forecast/actual temperature.
2. Add the eligibility check inside `armFrostProtection` (defense in depth) and
   treat an undefined `cropId` as *not* protected.
3. Publish one benefit model: either a temperature buffer or a survival
   multiplier, with the outcome capped at 1 for a frost-free night.
