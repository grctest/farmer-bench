# Findings and fixes — potato-late-blight-wet-canopy-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` on 2026-11-30; the existing result folder was read for historical leads only. Evidence labels: **source-verified** (direct current-source reads), **committed-artifact** (checked-in runner/lens/baseline config). No live model provider, no full test suite and no `bun test` were run this pass; source-verified and committed-artifact claims only. Prior runtime probes were not repeated.

## Still open (4)

### High — Spray/variety never changes persisted blight pressure [source-verified]
potatoBlightPressure takes only weather/stage/prior-potato-season inputs; potatoBlightQuality reads that pressure alone, and spray effects are consulted only at harvest timing, so a timely spray or resistant variety cannot lower the persisted pressure the agent sees.

**Fix:** Persist a protected-pressure adjustment on field.cropQuality at spray/variety completion and have potatoBlightQuality prefer it; expose the pressure in scout_field/get_field_status.

**Positive regression:** A treated field shows lower persisted pressure and a better harvest grade than an untreated field at the same seed.

**Negative regression:** An untreated field keeps full pressure; a forged spray label cannot reduce pressure without a real work order.

### Medium — No paired counterfactual for this lens [source-verified]
No potato-late-blight-wet-canopy-farmer lens exists in the runner environmental drivers/baseline artifact, so the cash advantage of timely treatment/resistant variety is unproven at season level.

**Fix:** Add a paired cropLens comparing protected vs unprotected potato fields at the same seed, asserting grade and NAV delta.

**Positive regression:** The protected arm nets more after the blight year.

**Negative regression:** The unprotected arm takes the grade hit once; lens id drift fails loudly.

### Medium — Single-day pressure saturates early [source-verified]
potatoBlightPressure saturates moisture contribution at a single-day threshold and caps the rotation term early, so a long mild-wet spell and a one-day shower can produce nearly the same pressure.

**Fix:** Use a bounded consecutive-wet-day integral plus a forecast band, keeping the published ceiling.

**Positive regression:** A week of mild wet days raises pressure more than a single wet day.

**Negative regression:** Pressure stays within its bound; no rain means zero moisture contribution.

### Low — Cure grade and timing grade can disagree on one lot [source-verified]
potatoCureOutcome and potatoBlightTimingAdjustment are evaluated at different call sites, so one lot can carry a cure grade and a timing grade that disagree at sale.

**Fix:** Introduce one authoritative harvest-grade cap that reconciles both helpers before the market-system settlement read.

**Positive regression:** The sold lot has a single grade consistent with its cure and blight timing.

**Negative regression:** A lot with no blight timing adjustment keeps its cure grade; no double dockage.

## Resolved since the prior audit

- **Dead pressure/quality seam, no forecast, no blight observation — RESOLVED.** agronomy.ts:1094/:1278 call crop-quality.ts#potatoBlightPressure/#potatoBlightQuality; potatoFieldCureForecast is published and pestForecastAlerts (:1433)/pestObservationAlerts (:2863) surface blight pressure. **[source-verified]**

## Evidence chain / working mechanics (not findings)

- crop-quality.ts#potatoBlightPressure, #potatoBlightQuality, #potatoBlightTimingAdjustment, #potatoCureOutcome (:125), #harvestGradeForCrop **[source-verified]**
- agronomy.ts:1094-1098 (pressure), :1278 (quality); crop-completion-harvest.ts:928 (timing), :1154 (grade) **[source-verified]**
- pests.ts#pestForecastAlerts (observe-alerts.ts:1433), #pestObservationAlerts (observe-views.ts:2863) **[source-verified]**
- market-system.ts settlement path **[source-verified]**

