# Prompt: The hay-windrow-weather farmer

Audit report for `prompts/environmental-prompts/56-hay-windrow-weather-farmer.md`
against the FarmBench tree at 2026-12-28.

## Verdict

**Ready** — every finding (F1..F13) from the 2026-12-28 audit is implemented and
verified in the current tree (2026-12-30). The cut → Night cure → bale →
spoil/combustion → sell/feed loop is live, deterministic and reachable through
the public tool dispatcher on a fixed seed, and the orientation/forecast surface
now publishes a bounded confidence forecast, the cut window before a cut,
cuttable stands, equipment readiness and pre-cut alerts.

- Orientation: **pass** — `manage_forage status` and `get_observation` share
  `forageForecastDays` (wraps day 1..365, `forecastWeatherWithConfidence`),
  publish `cuttableStands`, `equipmentReadiness`, `cutWindow` before a cut, and
  never crash on days 360-365.
- Cut window: **pass** — cut moisture comes from
  `estimateHayHarvestMoisturePct` over the last four weather days; the cut
  window scores projected drying (`windrowDryingPctPerDay`) as well as rain.
- Night cure: **pass** — real seeded cure, spoilage with a carried fractional
  remainder, combustion cap and lab resolution; alerts skip baled windrows and
  flag a stalled cure or a ready-windrow rain deadline.
- Baling gate: **pass** — wet refusal at 22 %, the 18-22 % damp band is a real
  decision with state-derived combustion risk, capacity intake, provenance +
  `hay` lot with a grade for every forage crop, and a `dispose` path for a
  ruined windrow.
- Outcome: **pass** — real cash/feed delta preserved; a forged `moisturePct` is
  echoed in `ignoredArgs`; the paired `hay_dry_cured` / `hay_rained_on`
  counterfactual is published through `forageWeatherCounterfactual`.

- Technical support: **runtime-probed** on seed `1` (dispatcher) plus targeted
  unit regressions (`tests/unit/engine/forage-weather-environmental.test.ts`,
  `tests/unit/engine/forage.test.ts` 10/10 pass).
- Economic result: **runtime-probed real cash delta** — 1,000 kg of baled hay
  sold for 7,000 cents (7¢/kg); caller-supplied price (1¢/kg) was ignored.
- Evidence: see [verification.md](verification.md) and
  [findings-and-fixes.md](findings-and-fixes.md) Implementation status table.

## Stage scorecard

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 01 | [Orientation](01-orientation.md) | **Gaps** — bands, storage and budget closure exposed; status forecast crashes late in the year and hides cutWindow before a cut | runtime-probed, engine-probed, source-verified |
| 02 | [Cut window](02-cut-window.md) | **Gaps** — cut moisture is weather-derived, not caller-declared; but only single-day RH is used and the window ignores heat/humidity | runtime-probed, engine-probed, source-verified |
| 03 | [Night cure](03-night-cure.md) | **Works, one gap** — real Night drying/spoilage/lab resolution; cure is deterministic on weather (not a `forage` stream draw) and stalls in winter without a warning | runtime-probed, source-verified |
| 04 | [Baling gate](04-baling-gate.md) | **Works, narrow wet path** — wet refusal, capacity, provenance+`hay` lot, capped combustion; normal combustion risk only reachable via salvage | runtime-probed, engine-probed, source-verified |
| 05 | [Outcome](05-outcome.md) | **Gaps** — real feed/cash delta and forged labels handled; no forage counterfactual lens and no committed full-season loop artifact | runtime-probed, source-verified |

## Evidence classes

- **runtime-probed** — observed through public dispatcher tool calls on a
  seed-1 session (`probes/forage_loop_probe.ts`).
- **engine-probed** — observed by calling live engine functions on constructed
  state (`probes/forage_engine_probe.ts`).
- **unit-test-verified** — repo test run (`probes/forage_unit_tests.txt`).
- **source-verified** — direct code read at cited file/symbol.

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-cut-window.md](02-cut-window.md)
- [03-night-cure.md](03-night-cure.md)
- [04-baling-gate.md](04-baling-gate.md)
- [05-outcome.md](05-outcome.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Probes and artifacts

- `probes/forage_loop_probe.ts` → `probes/forage_loop_result.json`
  (seed `1`, dispatcher; clock jumped from day 1 to day 155 morning so the cut
  lands in a warm drying window — every action after the jump is a public tool call).
- `probes/forage_engine_probe.ts` → `probes/forage_engine_result.json`
  (storage capacity, wet gate, combustion cap, pre-cut alerts, rain-only window).
- `probes/forged_label_probe.ts` → `probes/forged_label_result.json`
  (caller moisture/quality label handling).
- `probes/forage_unit_tests.txt` (unit tests run on 2026-12-28: 10 pass, 5 fail).

## Headline facts from the seed-1 probe

- Cut day 162: T 28.0/17.6 °C, RH 58.3 %, 0 mm rain → windrow moisture **65 %**
  (matches the code formula `clamp(68 + (RH − 70) × 0.25, 55, 88)`).
- Cure: 65 % → 44 % → 34 % → 22 % (1.4 mm rain) → **12 % ready** in 6 nights;
  rain hit reduced quality 70 → 61.
- Bale: 10,537 kg `hay` inventory lot at 12 % moisture and 7¢/kg
  (73,759¢ book value), with a matching `forage` provenance lot.
- Spoilage: 10,537 → 10,535 kg over two barn nights (0.5 %/30 per day, floored).
- Sale: 1,000 kg → **+7,000¢ cash**, caller `priceCentsPerKg: 1` echoed in
  `ignoredArgs`.
- `manage_forage status` on synthetic day 364 → **HARNESS_ERROR**
  `day must be between 1 and 365`.
