# Findings and fixes — worker heat safety

Verdict **READY-WITH-GAPS**: the hazard math is live and incidents post cash, but one certification discount disagrees and the exposure readout bypasses climate.

## F1 [Medium] `get_worker_exposure` reads raw weather

- **Where:** `src/farmbench/tools/registry/labor.ts:2085` handler uses
  `dailyWeather(seed, state.clock.day).tMaxC`; the Night roll uses
  `weatherForStateRead` (`src/farmbench/engine/labor-system.ts:825`).
- **Why:** in a non-neutral climate regime the previewed heat factor differs from the settled one; the agent plans against the wrong number.
- **Fix:** read through `weatherForStateRead` with `state.climate` and `yearIndex`.
- **Evidence:** source-verified.

## F2 [Medium] Ergonomic certified mitigation is 0.75, incident is 0.5

- **Where:** `src/farmbench/engine/safety-system.ts#ergonomicInjuryRate` (literal 0.75) vs.
  `src/farmbench/engine/safety.ts#certifiedRateMultiplier` (0.5).
- **Why:** the same certificate buys two different reductions; a certified hand faces a different ergonomic risk than the published incident discount implies.
- **Fix:** call `certifiedRateMultiplier(certified)` in both.
- **Evidence:** source-verified.

## F3 [Medium] No paired heat-safety lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Why:** the "hot week delta" is inferred, not measured; risk is a low-probability roll.
- **Fix:** add a PPE/certified vs. unprotected pair on a forced hot week with a NAV metric and regenerate the reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## F4 [Medium] Heat factor is uncapped and humidity-blind

- **Where:** `src/farmbench/engine/safety-system.ts#heatInjuryFactor`.
- **Fix:** cap at a published maximum and add a humidity/WBGT term.
- **Evidence:** source-verified.

## F5 [Low] Incident readout is a count only

- **Where:** `src/farmbench/tools/registry/observe.ts#get_safety_status`.
- **Fix:** publish bounded incident rows and per-worker missing certifications with enabling tools.
- **Evidence:** source-verified.

## F6 [Low] Safety gate ignores heat/fatigue/PPE

- **Where:** `src/farmbench/engine/safety.ts#evaluateWorkSafety`.
- **Fix:** add refusal reasons with an enabling rest/PPE tool.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `heatInjuryFactor` feeds the Night injury roll from regime-aware weather.
- **source-verified** `safetyIncidentRate` applies the certified discount, fatigue and PPE clamp.
- **source-verified** `evaluateWorkSafety` refuses uncertified spray/pesticide/equipment/haul assignments.
- **source-verified** `recordSafetyIncident` posts a balanced cash/payable loss with a notice.
