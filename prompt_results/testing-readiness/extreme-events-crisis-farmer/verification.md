# Verification

## Fixed setup

Seed 1 (as instructed), current `realism_v1` ruleset, 365-day horizon, source-only. Runtime **not re-probed**: no dispatcher probe, test suite, full check chain or live model provider; no lat CLI. Every claim is a static reading of the current tree.

## Evidence classes

- **source-verified** - a guard, caller or state shape was read at the cited file:line and the outcome follows by inspection.
- **committed-artifact** - none used.
- **runtime-probed** - none; no runtime probe was authorized.

All findings are source-verified. "Accepted today" means the source condition cannot reject the value; it was not demonstrated by executing anything.

## What was verified

- Full reads: `events-breadth.ts`, `weather-compound-disasters.ts`, `work-windows.ts`, `registry/work-windows.ts`, `emergency-response.ts` (engine), `registry/emergency-response.ts`, `disaster-aid.ts`, `registry/disaster-aid.ts`, `competitor-arena.ts`, `difficulty.ts`.
- Targeted reads: `events.ts` (arming, heat-dome bands, `createEventSystem`, staging, scoring, compound helpers), `calibrated-weather.ts` extremes, `supply-shocks.ts` core, `timing-curves.ts` loss factors, `crop-kill-gates.ts` heat gates, `agronomy.ts` hail/heat composition, `insurance-engine.ts` claim notice/readiness, `non-crop-insurance.ts#claimNoticeMet`, `scenario-library.ts` packs/families/validation, `crop-completion-harvest.ts` and `observe-views.ts` shatter paths, `disaster-aid.ts` registry due-day conversion.
- Design docs: `README.md`, `lat.md/events-markets.md`, `weather.md`, `runner-scripts.md`, `information-programs.md`, `scoring.md`, `crops.md` (yield/weather sections), `invariants.md`, `error-model.md`, `finance.md`, `scheduler.md`, `state-seams.md`, `state-model.md`, `core-primitives.md`, `testing.md`.

## What was not verified

- No runtime behaviour of any event, incident, aid or scoring path (no probe authorized); "survival under extremes" cannot be assessed.
- Not every non-test `lat.md` file was read end to end; unrelated families were sampled.
- Catalog JSON probabilities, sealed baseline artifacts and the test suite were not audited.
- The hail/frost "applied once" conclusions are call-graph findings (one production caller each), not runtime traces.

## Search queries used

```
grep -rn "COMPOUND_DISASTER_CAMPAIGNS" src/farmbench
grep -rn "rollEvents|scoreEventResponse|stageForTick|isEventActive|eventMagnitude|stockOutImpact|eventLossCents" src/farmbench tests
grep -rn "applyDifficulty" src/farmbench
grep -n "shockFrequencyMultiplierFor" -A 25 src/farmbench/engine/run-config.ts
grep -rn "domeLossPerDay|tMaxUpliftC|impactBandMidpoint" src/farmbench/engine
grep -rn "evaluateDisasterAid|recordAidFiling|claimNoticeMet" src/farmbench
grep -rn "72|CROP_LOSS_NOTICE_HOURS|reportCropLossNotice" src/farmbench/engine/insurance-engine.ts
```

## Evidence summary

| Severity | Count | Ids |
| --- | --- | --- |
| Critical | 0 | - |
| High | 1 | E-01 |
| Medium | 6 | E-02, E-03, E-04, E-05, E-06, E-07 |
| Low | 4 | E-08, E-09, E-10, E-11 |

Verdict: **partially functional** - the event/incident/aid machinery is real and mostly fail-closed, but the campaign lifecycle, response scoring, loss bounds, aid lag and difficulty authority need the exact fixes above.
