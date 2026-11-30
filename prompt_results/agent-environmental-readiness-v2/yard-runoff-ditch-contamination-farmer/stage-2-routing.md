# Stage 2 — Routing

The helper derives a real share from rain and containment rather than a caller-supplied risk flag, but its only live input is hardcoded; **source-verified**.

## Trace

- `src/farmbench/engine/tile-drainage.ts#yardRunoffRouting` (`:676-694`) returns `{routedToDitch:false, contaminationRisk:0}` when `!yardRunoffTowardDitch || contained`, otherwise `contaminationRisk = round(min(1, 0.3 + rainMm/50))` with warning `yard_runoff:effluent_splash_routed_to_ditch_contain_yard`. Rain is a validated finite non-negative input (`:681-683`).
- Its **only** caller is `src/farmbench/engine/tile-drainage.ts#drainageNightEffects:760-764`, which forwards `input.yardRunoffTowardDitch`/`input.contained` unchanged.
- The **only** caller of `drainageNightEffects` is `src/farmbench/engine/automation.ts#advanceDrainageNight:201-232`, which passes `yardRunoffTowardDitch: false` and `contained: true` literally at `:219-220`. It is invoked once per Night from the canonical automation pass (`:388`).

## Verdict

**Helper works, live input forged.** The math is correct and caller-flag-free, but the nightly path neutralises it: `routedToDitch` is always false and `contaminationRisk` always 0 in a real run. See Y-F1.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: yardRunoffRouting (:683) computes a share but the Night caller hardcodes containment (High). Open lens-level caveats: High Hardcoded containment neutralises routing at its only Night caller (see findings-and-fixes.md).
