# Summer heat-spike farmer — agentic readiness audit

Narrow environmental lens: a seeded summer heat spike adds several degrees to daily maximum
and minimum temperature and reaches crops, livestock and worker safety.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified
farm", horizon 365 days. Runtime: **not re-probed**.

## Overall verdict

**original verdict -> enhanced verdict: Fully functional -> Functional with caveats.**

The spike is drawn from the seeded weather stream on summer months, raises `tMaxC` by 5-9 °C
and `tMinC` by 0.4× that, and the spiked temperature is what settlement-side consumers read.
The raised maximum reaches flowering-heat yield loss
(`agronomy.ts:1804` → `timing-curves.ts:699`), livestock heat intake
(`livestock-tick.ts:838` → `livestock-ration.ts#heatIntakeFactor`), and worker heat injury
(`labor-system.ts:798` → `safety-system.ts#heatInjuryFactor`), all of which feed value/NAV.

The prompt's "suspected dead/advisory seam" (spike used only to publish a notice) is **not
current**: the spike mutates realised weather before those settlement consumers run.

The caveat that changed the verdict: the public `get_weather_forecast` tool does **not** see the
spike. It calls `forecastWeatherWithConfidence` with no field and no climate catalog
(`src/farmbench/tools/registry/observe.ts:551-556`), so `forecastWeather` takes the raw
`dailyWeather(seed, targetDay)` branch (`src/farmbench/engine/weather.ts:597-598`) and the
generator has no spike; the draw lives only in the climate-regime wrappers
(`weather.ts:1357-1372`, `:1892-1907`). See F79-4 and NEW-01.

### Enhancement pass

Re-verified this pass: 2 confirmed, 2 corrected, 0 invalidated, 1 new. Counts below changed from
4 Low to 2 Medium + 3 Low; F79-4 was raised Low -> Medium after the forecast path was traced.

## Technical vs economic result

- Technical: trigger, crop, animal and worker reach are source-verified and live. The
  no-field/no-catalog forecast path is the exception: it resolves raw `dailyWeather`, not the
  spiked truth.
- Economic: the spike raises heat losses and lowers flowering yield, so a spike year should
  settle a real loss versus a non-spike seed. Magnitude not runtime-probed.

## Stage index

| Stage | Document | Verdict |
| --- | --- | --- |
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2. Trigger | [stage-2-trigger.md](stage-2-trigger.md) | Functional |
| 3. Crop reach | [stage-3-crop-reach.md](stage-3-crop-reach.md) | Functional |
| 4. Animal and worker reach | [stage-4-animal-worker-reach.md](stage-4-animal-worker-reach.md) | Functional |
| 5. Profit | [stage-5-profit.md](stage-5-profit.md) | Functional (not re-probed) |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 0 Critical, 0 High, 2 Medium, 3 Low.

## Verification

See [verification.md](verification.md).
