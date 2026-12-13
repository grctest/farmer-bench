# Humidity, leaf wetness and disease - agentic readiness audit

Fresh source-only audit of the humidity -> leaf-wetness -> disease-pressure loop against current
`src/farmbench`, for prompt `prompts/environmental-prompts/17-humidity-leaf-wetness-disease-farmer.md`.

**Verdict: PASS WITH RESIDUALS.** The chain is live end to end at source level: daily relative
humidity is a real seeded variable, leaf-wetness hours are derived from rain, dew and humidity,
wetness scales disease growth and infection pressure in the agronomy tick, the per-field pressure is
persisted on the stand, scouting publishes degree days, wetness and an economic threshold, and
fungicide work orders suppress pressure for 21 days and earn harvest-window credit. The residuals
are a latched stand telemetry pair that never clears, a weather-blind scout quality read, a
regime-blind free forecast and a reference lens that is a synthetic yield patch rather than a
disease experiment.

Runtime behavior was **not re-probed**: this audit ran no app, no dispatcher probe, no test suite
and no model provider. Every claim is either **source-verified** (`file#symbol`, with line numbers)
or **committed-artifact** (`docs/reference/scripted-year-baseline.json`, `docs/issue-registry.json`).

## Stage documents

| Stage | Document | Result |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Humidity, rain, wetness and infection pressure published with enabling tools; field microclimate omits RH |
| 2. Humidity signal | [02-humidity-signal.md](02-humidity-signal.md) | Real, variable, non-neutral, regime-aware; provisional model, not dewpoint-calibrated |
| 3. Leaf wetness | [03-leaf-wetness.md](03-leaf-wetness.md) | Rain/dew/humidity hours are live; no drying term; latched persistence |
| 4. Infection pressure | [04-infection-pressure.md](04-infection-pressure.md) | Live and consequential to yield and price; stale latch and zonal disconnect |
| 5. Decision | [05-decision.md](05-decision.md) | Scout -> threshold -> spray -> suppression loop works; scout components weather-blind |
| 6. Greenhouse parallel | [06-greenhouse-parallel.md](06-greenhouse-parallel.md) | Humidity drives under-cover disease and settlement; weather source is regime-blind |
| 7. Profit | [07-profit.md](07-profit.md) | Mechanically priced through yield and grade; reference lens is a fixed proxy |

Cross-cutting: [findings-and-fixes.md](findings-and-fixes.md).

## Finding counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 5 |
| Low | 5 |

## What changed since the matching audit

The prompt's post-remediation notes say Y-01 is narrowed (`economicThreshold` now published by
`scout_field`) and Y-03 is live (severity factor, regime-aware observation weather). Both reproduce
in source: `field-work-advisory.ts#pestEpidemiologyAdvice` returns `economicThreshold` inside
`treatment`, `scout_field` echoes it under `epidemiology`, and `observe-views.ts` resolves weather
through the regime-aware `weatherForStateRead`. They are not re-reported.

The matching audit's HL-01 through HL-04 still reproduce and keep their ids (the issue registry
`docs/issue-registry.json` keys on them). New findings this pass: HL-05 (latched stand telemetry),
HL-06 (regime-blind free forecast), HL-07 (microclimate leaves regional humidity), HL-08
(microclimate readout omits humidity), HL-09 (alert pools guilds), HL-10 (zonal disease pressure is
not fed by the stand infection chain). The remaining High caveat - "pressure is still derived
post-settlement and the profit lens is a fixed proxy" - narrows to the profit lens (HL-01):
infection pressure is derived and consumed inside the same agronomy tick before quality settlement,
so the post-settlement half does not reproduce.
