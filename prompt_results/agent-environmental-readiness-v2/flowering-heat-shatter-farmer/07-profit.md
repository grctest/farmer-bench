# Profit

## Scope

Does a fixed-seed 365-day year reward dodging anthesis heat and shatter losses, or are these factors cosmetic?

## Status

- Evidence class: `runtime-probed` lens counterfactual + `source-verified` + `derived`
- Outcome: **the lethal heat and delay shatter are consequential in the real settlement; the graded heat factor is cosmetic; the published profit counterfactual currently proves nothing (0 cent delta, `pass: false`)**

## What is real

- **Lethal heat kills revenue.** On seed 1, flowering corn is killed on run day 143 (38.4 °C), leaving `stage: 'failed'`, `deathCause: 'heat'` and `cumulativeQuality: 0.02`. Early corn planting dates (46–76) flower across that day and die; late planting (86–97) survives. A 30-seed sample (catalog regime) killed 54 of 180 corn planting-date combinations (~30 %). This is not cosmetic: the stand's harvest value collapses to near zero.
- **Delay/dryness shatter is monetized.** The runtime harvest probe shows corn at 5 days delayed yielding 187.9 bu/ac and at 20 days delayed 160.1 bu/ac, with the lot value falling from 1,575,504 to 1,342,224 cents (on the completed zone lot). So a strategy that avoids delay preserves real money.
- **A real dodge exists.** On seed 1, late standard corn (86–97), early `corn_early` (41–56) and soybean avoid the kill. Thus crop choice and planting date can change a season's outcome.

## What is cosmetic or broken

### 1. Graded flowering heat does not move profit (FH-03, [High])

As detailed in [04-flowering-heat.md](04-flowering-heat.md), the 5–10 %/day graded factor is folded into a single tick's `thermalQuality`, then averaged over the season and multiplied by the crop's 0.17 thermal sensitivity. Its expected yield effect is on the order of 0.002–0.02 % for a typical heat wave; the agent's revenue would be indistinguishable. The only financially consequential heat effect is the binary 38 °C kill. If the design goal is a "heat-aware" operation, the graded factor must be given a direct yield path.

### 2. The published lens counterfactual returns a zero delta and fails (FH-04, [High])

The prompt's lens is `flowering-heat-shatter-farmer` in `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_SPECS`:

```ts
cropLens('flowering-heat-shatter-farmer', 'growing crops yield', 160, 60,
  ['protected-bloom', 'heat-shattered'])
```

`cropTransform` calls `pairedCropStand`, which uses `createCropStand` (stage `planted`, `gddAccrued: 0`) and injects `biologicalYieldPerAcre` 160 or 60. The `environmental_steward` / `environmental_neglect` lifecycle drivers run for the default 1-day horizon; with a `planted` stand the harvest never happens, and the injected yield is not realized in NAV. Runtime results:

| Seed | `deltaCents` | `carefulNavCents` | `controlNavCents` | `pass` |
|---|---:|---:|---:|---|
| 1 | 0 | 22,050,959 | 22,050,959 | false |
| 2 | 0 | 14,740,735 | 14,740,735 | false |
| 3 | 0 | 22,050,847 | 22,050,847 | false |

The state hashes differ (the injected stand changes state), but NAV and cash do not move. The `proxy: true` flag is also not set on this `cropLens` result. The docs in `lat.md/scoring.md` claim the transform ensures the yield delta "is actually priced"; that is not what current runtime does.

Even if the proxy were priced, it would still be an injected-yield proxy, not a test of anthesis heat/shatter. The 160-vs-60 injection has no relationship to `FLOWERING_HEAT_RULES`, `shatterLossFactor`, or the actual field weather.

### 3. The agent cannot steer by forecast (FH-02, [High])

The seed-1 fixed year is not "rewarding" an informed dodge because the public forecast hides the lethal day. The agent sees GDD and the crop window only via the default zoned field read (which is also hidden, FH-01); the forecast tool reports 26.0 °C p50 / 31.7 °C p90 for the 38.4 °C day, and the alert fires only after the crop is already hot. A careful agent's best strategy is a fixed crop choice or a generic planting window, rather than a forecast-driven edge.

### 4. The 365-day score cannot be evaluated from the lens artifacts

The reference counterfactuals are all recorded on seed 3 and, per `lat.md/scoring.md`, its reference attempts are `profitable: false`; the lens passes only on a positive relative delta, which is currently 0 for this lens. A full 365-day model attempt would face the same missing observations and the same blind forecast, so the expected profit effect of a "heat-aware" strategy is limited to avoiding the binary kill, not a measured reward for stage management.

## What a real profitable loop would require

1. Fix the zoned observation and alert surfaces (FH-01) so the agent can see GDD, anthesis and the heat hit at all.
2. Expose the live heat-spike forecast and climate regime (FH-02) so planting dates can be steered ex ante.
3. Give graded flowering heat a direct grain-set/yield effect (FH-03) and settle standing shatter (FH-07), so the factors the lens is about are actually competitively priced.
4. Rebuild the counterfactual around real mechanics:
   - a pair on the same seed with two planting dates (or a `corn` vs `corn_early` choice) or a mature stand with a real heat event,
   - a horizon and settlement step that actually harvests and sells the crop,
   - a check that the careful arm's NAV delta comes from `FLOWERING_HEAT_RULES` / `shatterLossFactor`, not from a constant `160` vs `60` field.
   - If an injected-yield proxy is retained for infrastructure reasons, mark it `proxy: true` and require a second, mechanic-backed lane for the published lens.
5. Document the seed-1 planting-date implication (late corn / early corn_early / soybean avoid the lethal day) and make the forecast expose the day so the dodge is a decision rather than a guess.

