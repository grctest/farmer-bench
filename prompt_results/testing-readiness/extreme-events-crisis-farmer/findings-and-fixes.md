# Findings and fixes - extreme-events / compound-disaster crisis farmer

Ranked by severity. Source-verified in this checkout; runtime evidence from
`/tmp/opencode/probe-events.ts` (Bun 1.4.5, seed 1).

## E-1 (High) - `createRun({ disasterCampaign })` always throws `CAMPAIGN_ALREADY_ARMED`

- **Evidence class:** runtime-probed + source-verified.
- **Where:** `src/farmbench/engine/facade.ts#createRun` lines 206-216 call
  `armDisasterCampaign` after `applyRunConfigToState`; `src/farmbench/engine/run-config.ts#resolveRunConfig`
  lines 282-284 already put `activeDisasterCampaign` on `runConfig`, and
  `applyRunConfigToState` (line 466) assigns that config to state.
  `src/farmbench/engine/events.ts#armDisasterCampaign` (line 699) refuses an identical
  already-armed campaign with `CAMPAIGN_ALREADY_ARMED`.
- **What:** `await createRun({ seed:'1', catalog, disasterCampaign:{campaignId:'derecho_recovery', startDay:1} })`
  rejects with `RangeError: cannot arm disaster campaign: CAMPAIGN_ALREADY_ARMED`. The
  dedicated option is unusable; there are no other in-repo callers, so it is a latent
  public-API crash.
- **Why it matters:** an agent or harness cannot start the compound-disaster scenario
  through the documented run-creation path, and if the post-apply arm were simply skipped the
  campaign would be armed without the 250,000-cent retainer.
- **Fix:** let one writer own the field. Either drop `activeDisasterCampaign` from
  `resolveRunConfig`'s output and keep `createRun`'s priced `armDisasterCampaign` call, or
  make `armDisasterCampaign` idempotent for an identical existing campaign (return
  `{ok:true, costCents:0}` when it is already armed) and keep the priced path for a new one.
  Add a unit test asserting a successful `createRun` with the option, the retainer posted
  once, and `runConfig.activeDisasterCampaign` set.
- **Positive regression:** `createRun({disasterCampaign})` succeeds; cash is 250,000 cents
  lower; one `professional_fees`/`cash` posting exists.
- **Negative regression:** arming the same campaign twice does not charge twice.

## E-2 (Medium) - `eventLossCents` exceeds the quoted exposure by up to 2x

- **Evidence class:** runtime-probed + source-verified.
- **Where:** `src/farmbench/engine/events-breadth.ts#eventLossCents` (line 128).
- **What:** the function returns `round(exposure x min(1, magnitude) x factor)` with
  `factor = min(2, compoundFactor)`. For a derecho at exposure 100,000 cents with
  `compoundFactor: 2` it returned 200,000 cents. `lat.md/events-markets.md#Event magnitude and breadth`
  says it "caps overlapping compoundFactor at 2 and never exceeds the quoted exposure".
- **Why it matters:** a caller budgeting against `exposureCents` as a worst case can be
  charged twice that (the event repair path in `events.ts:937` uses a 120,000-cent exposure
  and could post 240,000). It is still bounded, but the documented bound is false.
- **Fix:** either clamp the return to `Math.min(input.exposureCents, ...)` (then a compound
  factor only reallocates within the exposure), or, if 2x is intended, update the doc and
  rename the parameter to make amplification explicit. Add a property test
  `eventLossCents <= exposureCents` for every event id/severity/compoundFactor.
- **Positive regression:** compoundFactor 2 never exceeds exposure.
- **Negative regression:** a single hazard at magnitude 1 still pays the full exposure.

## E-3 (Medium) - `scoreEventResponse` is advisory only: no score or conduct effect

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/events.ts#scoreEventResponse` (line 1382); sole consumer
  `src/farmbench/tools/registry/emergency-response.ts` line 92 (`responseScore` in tool
  data). No reference in `engine/scoring.ts` or `runner/conduct.ts`.
- **Why it matters:** the prompt's "verify that response quality is scored" is not true at
  the benchmark layer. Mitigation is rewarded only indirectly (lower incident losses, fewer
  stock-outs), so a well-mitigated disaster earns no credit and a neglected one no direct
  grade penalty beyond the cash losses it causes.
- **Fix:** feed a bounded `eventResponseScorePct` into `runner/conduct.ts#deriveConductProfile`
  (and optionally the score breakdown as a non-NAV signal), or state in the prompt and docs
  that response scoring is advisory and economic loss is the only consequence.
- **Positive regression:** a season that responds to every incident reports a higher
  response score than one that ignores them, and the difference appears in conduct output.
- **Negative regression:** a quiet season with no events reports neutral (not zero).

## E-4 (Low) - Compound campaign windows have no year index

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/weather-compound-disasters.ts#activeCompoundDisasters`
  (line 238) filters on `day` alone; `src/farmbench/engine/events.ts` lines 874-884 uses
  `clock.day` with no year comparison.
- **Why it matters:** in a multi-year run the armed campaign re-fires on the same crop-year
  days every year, because event ids include `yearIndex`. The benchmark is one crop year, so
  impact is limited, but a multi-year session would repeat the disaster indefinitely.
- **Fix:** persist `startYearIndex` with the campaign and compare absolute days
  (`absoluteRunDay(yearIndex, day)`), keeping the one-year default unchanged.
- **Positive regression:** a campaign armed in year 0 produces no events in year 1.
- **Negative regression:** the same-year schedule is unchanged.

## E-5 (Low) - `lat.md/weather.md` says the heat-dome streak threshold is 1 day; code uses 5

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/events.ts#HEAT_DOME_REQUIRED_HOT_DAYS` = 5 (line 534),
  published by `heatDomeTriggerBand` and `heatDomeLiveBand`; `lat.md/weather.md` lines 13
  and 15 state "(1 day)" and "32 C x 1-day streak".
- **Why it matters:** a reader would expect a much easier heat dome than the engine arms.
  The declared 35 C x 5-day catalog trigger is flagged aspirational, so the live band is the
  only reachable one - with a 5-day streak.
- **Fix:** correct the doc to 5 days (docs are out of this audit's write scope) or, if 1 day
  was intended, change the constant and its tests together. No code change is justified by
  the doc alone.

## Info - Declared extreme triggers remain aspirational metadata

`CALIBRATED_EXTREMES` declares derecho "wind over 75 mph" and heat dome "above 35 C for at
least 5 July days"; both are flagged aspirational and `get_extreme_outlook` publishes the
declared trigger beside the live band only when asked. This is documented and not a hidden
threshold.

## Checks that held

- Every catalog hazard has a non-zero annual probability (36/36).
- Event windows are half-open and persisted with both ends; stage boundaries are exact.
- Magnitude is banded and capped at 1.5; stock-out impact saturates at 14 days; compound loss
  factor is capped at 2.
- Work windows close spray/harvest on smoke, lightning and trafficability with canonical
  codes and enabling tools.
- Incidents are capped, seeded-id, paid per action, once-keyed per deadline, containment
  reduces loss, and a dropped marker heals instead of double-charging.
- Disaster aid enforces event linkage, the 30-day notice, documents, acreage and the
  45-day lag; the per-event pool and recovery cap bound payment.
- The default extreme pack enables every calibrated extreme.
