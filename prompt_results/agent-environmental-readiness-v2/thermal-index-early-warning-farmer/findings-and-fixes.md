# Findings and fixes - thermal index early warning

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## High

### H1. Two heat-danger rules disagree, and the THI-80 rule has no heat consumer

- Evidence: `src/farmbench/engine/livestock-depth.ts#stressIsDangerous` uses
  `HEAT_DANGER_THI = 80` for heat (line 304), while
  `#heatStressDanger(tMaxC, rhPct)` compares THI against
  `heatStressThresholdForHumidity(rhPct)` (the 32 C band). The live tick uses
  `stressIsDangerous` for cold only (`livestock-tick.ts` line 237), and the
  breeding path uses the humidity-derived margin (`thiConceptionPenalty`).
  The prompt's caveat records the disagreement.
- Impact: the observation can flag heat danger that settlement ignores, or miss one it prices - the agent cannot trust the flag.
- Fix: pick one rule (recommend THI-80 or a species THI table) and use it in the tick, breeding, observation and foundation read; add a parity test.

## Medium

### M1. No forecasted thermal margin / early warning

- Evidence: flags are for the current day only; the 7-day forecast is available but not applied.
- Fix: publish `thiTomorrow`/`windChillTomorrow` and the margin over threshold, using the bounded forecast.

### M2. Delivery is observation-only with no enabling tool

- Evidence: `heatDanger`/`coldDanger` are bare booleans in `observe-views.ts`/`foundation.ts`; no alert or enabling tool accompanies them.
- Fix: add a thermal alert with severity from the margin and `enablingTool: 'manage_livestock'` (or water ops for stock water).

### M3. No warning-keyed response action

- Evidence: mitigations exist but no tool reads the thermal flag to apply them.
- Fix: add `manage_livestock action=thermal_response` that reads the flag and applies bounded mitigation with a cost.

## Low

### L1. THI ignores wind and solar

- Evidence: `heatStressIndex` uses temperature and humidity only.
- Fix: document the limitation or add a wind adjustment.

### L2. One cold threshold for all species

- Evidence: `COLD_DANGER_WINDCHILL_C` is a single -12 C.
- Fix: derive from species hardiness/welfare profiles.

## Checked and working

- `heatStressIndex`, `coldStressIndex` and `stressIsDangerous` all have live callers (tick, breeding, observation, foundation) - the "dead helper" hypothesis is false.
- Cold wind-chill danger drives a real health/mortality penalty reduced by shelter.
- THI enters the conception penalty on a humidity-derived band.
- Both indices are re-exported for external callers.
