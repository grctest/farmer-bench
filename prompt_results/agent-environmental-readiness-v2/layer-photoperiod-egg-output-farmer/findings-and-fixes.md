# Findings and fixes — layer-photoperiod-egg-output-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` on 2026-11-30; the existing result folder was read for historical leads only. Evidence labels: **source-verified** (direct current-source reads), **committed-artifact** (checked-in runner/lens/baseline config). No live model provider, no full test suite and no `bun test` were run this pass; source-verified and committed-artifact claims only. Prior runtime probes were not repeated.

## Still open (4)

### Medium — Status omits the clock/age factor [source-verified]
The flock readout shows light hours, lay multiplier and molt but not the clock/age factor that layerLayMultiplier (:444) folds in, so the agent cannot attribute a production change to lighting versus age.

**Fix:** Publish the age/clock factor alongside layerLayMultiplier and light hours in poultryFlockObservation.

**Positive regression:** Status lay multiplier equals the value applied to the egg lot.

**Negative regression:** A molting flock shows suppressed output; a forged light label cannot change the factor.

### Medium — Lighting is free [source-verified]
The light programme tool mutates persisted hours within 8-18 h bounds but posts no energy cost, so maintaining 16 h lighting is free compared with a short-day programme.

**Fix:** Charge a bounded lighting energy cost on advanceLayerProgramNight (labor-system.ts:779) proportional to hours above the 8 h floor.

**Positive regression:** A long-day programme pays more energy and earns more eggs at the same seed.

**Negative regression:** A short-day programme pays less; a failed charge leaves light hours unchanged.

### Medium — No paired lighting counterfactual lens [source-verified]
No layer-photoperiod-egg-output-farmer lens exists in the runner drivers/baseline artifact, so the revenue difference between maintained and short-day lighting is unproven.

**Fix:** Add a paired cropLens comparing maintained vs short-day lighting plus a molt arm at the same seed, asserting egg revenue and NAV delta.

**Positive regression:** The maintained-light arm earns more than the short-day arm; molt suppresses both.

**Negative regression:** Molt never increases output; lens id drift fails loudly.

### Low — Stale posting-authority citation [source-verified]
The prior doc cited the egg-lot posting authority at a location that has since moved; the live writer is advanceLayerProgramNight (labor-system.ts:779), so a reader following the old citation will not find the single writer.

**Fix:** Update the doc/reference citation to poultry.ts#advanceLayerProgramNight and its labor-system.ts:779 shared Night caller.

**Positive regression:** Citation points at the one Night writer that posts the egg lot.

**Negative regression:** No second writer is implied; no code change is required for this documentation-only item.

## Resolved since the prior audit

- **Lay multiplier not reaching egg lot / molt not suppressing / unbounded tool / no Night advance — RESOLVED.** poultry.ts#layerLayMultiplier (:444) feeds advanceLayerProgramNight (labor-system.ts:779); molt applies a 0.15 factor (:507); the light tool enforces 8-18 h; the programme advances nightly. **[source-verified]**

## Evidence chain / working mechanics (not findings)

- poultry.ts#layerLayMultiplier (:444), #STIMULATORY_LIGHT_HOURS=14 (:35), #advanceLayerProgramNight (called labor-system.ts:779), #poultryFlockObservation, #poultryNextActions (:757) **[source-verified]**
- automation-effects.ts#EGG_CENTS_PER_DOZEN (:51) **[source-verified]**
- tools/registry/poultry.ts; market-system.ts; scoring.ts#computeNav **[source-verified]**

