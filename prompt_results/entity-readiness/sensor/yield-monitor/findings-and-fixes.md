# Findings and fixes: yield monitor

Evidence: source-verified. No runtime probe.

## F-01 (Medium) Advertised strip-trial precision is not wired

- Where: catalog description `src/farmbench/engine/info-sensors.ts:34-90`; strip-trial estimation `src/farmbench/engine/strip-trials.ts#stripTrialEstimate` has no sensor input.
- Why it matters: the agent pays 42,000c for a benefit the source does not implement; only scouting noise changes.
- Fix: either read `scoutingSensorMultiplier` (or a dedicated yield-monitor multiplier) in the strip-trial noise term, or remove the claim from the catalog description.
- Positive regression: an installed yield monitor reduces the strip-trial plot noise.
- Negative regression: without a monitor the published noise is unchanged, and the canonical yield truth is identical either way.
