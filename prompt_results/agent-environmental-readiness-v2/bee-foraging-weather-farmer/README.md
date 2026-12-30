# Prompt: The bee-foraging-weather farmer

## Verdict (post-implementation, 2026-12-30)

**Ready.** Every residual finding from the 2026-12-28 audit is implemented and
verified by tests and fixed-seed probes: the prompt-cited envelope
`pollinationForageWeather` is the live pollination weather resolver, honey grade
is weather-driven through the persisted forage-stress EMA, `assess_hive_siting`
accepts its arguments through the dispatcher, `get_apiary_quality` publishes the
weather drivers behind `forageIndex`, `get_bee_treatment_guard` falls back to a
live colony, `forage_report` publishes the same weather-only index as settlement
with bloom reported separately, observation raises grounded/dearth/water alerts,
`manage_bees place` accepts the `placement` alias, the foraging counterfactual
runs the real seeded apiary math, `inspect_contracts` publishes the realized
pollination factor, and harvest publishes its grade inputs. See
[findings-and-fixes.md](findings-and-fixes.md#implementation-status) for the
per-finding evidence. The 2026-12-28 audit text below is retained as the
original evidence record.

Audit of whether rain, wind and temperature gate bee flight and nectar
collection end-to-end through the public tool surface over a 365-day season.
Re-derived on 2026-12-28 from the current `src/` and `lat.md/` tree.

## Overall verdict

**Conditionally ready — the weather-gated foraging loop is live and
consequential, with one dead prompt-cited helper and several readout/tooling
gaps.**

- Foraging weather is **live** in the daily apiary tick: `get_observation`
  publishes the resolved weather and the same `forageIndex` that settlement
  uses, and honey gain falls to zero on driving-rain days and scales with the
  index (runtime-probed, seed `1`). `manage_bees forage_report` exposes the
  weather drivers too, though its index applies the bloom gate (see L-02).
- Placement and bloom raise the nectar baseline; pollination weather reaches
  crop yield through `canonicalPollinationFactor`; harvest and sale settle to
  cash.
- Residual gaps: the prompt-cited `pollinationForageWeather` helper is dead in
  `src/`, honey grade is not weather-driven, `assess_hive_siting` is exposed
  but rejects every argument through the dispatcher, and `get_apiary_quality`
  omits the weather drivers behind the published index.

## Evidence classes used

| Class | Meaning |
|---|---|
| `source-verified` | File/symbol resolved and inspected in the current tree. |
| `runtime-probed` | Executed on a fixed seed (`1`) through the engine/tool surface; no live model provider used. |
| `doc-derived` | Read from `lat.md` design docs. |

## Stage reports

- [01-orientation.md](01-orientation.md) — can the agent see weather and forage state at each hive?
- [02-placement.md](02-placement.md) — siting, geography and bloom baseline.
- [03-flight-gating.md](03-flight-gating.md) — temperature bands, rain, wind, smoke and drought gates.
- [04-nectar-collection.md](04-nectar-collection.md) — does weather actually move daily honey gain?
- [05-pollination-overlap.md](05-pollination-overlap.md) — does bad forage weather reduce pollination efficacy?
- [06-harvest-grade.md](06-harvest-grade.md) — harvest, grade, capacity and cash settlement.
- [07-profit.md](07-profit.md) — whether a fixed-seed year rewards weather-aware play.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked defects and exact fixes.
- [verification.md](verification.md) — symbol/anchor resolution and probe log.

## Probe summary (seed `1`)

| Check | Result | Evidence |
|---|---|---|
| Nectar-season grounded days (days 80–260) | 29 / 181 days grounded | `runtime-probed` |
| Optimal days (index ≥ 0.75) | 108 / 181 days | `runtime-probed` |
| Honey gain on grounded day | `0` kg | `runtime-probed` |
| Honey gain on optimal day | ~`0.097` kg/day (2 hives, 4 ticks) | `runtime-probed` |
| Cold-day gain (`tMax` 9.2 °C, index 0.14) | ~`0.018` kg/day | `runtime-probed` |
| Near-bloom placement vs unplaced (to day 240) | 13.87 kg vs 12.06 kg (+15%) | `runtime-probed` |
| Harvest 30 lb lot → sale 10 lb | 13,500¢ lot / 4,500¢ cash for 10 lb | `runtime-probed` |

## Scope

Lens only: weather-gated bee foraging and honey gain. Crop agronomy, cattle,
poultry, greenhouse and marketing were only inspected where the pollination
contract or the apiary path required them. Owner home life and post-death
succession are out of scope.

## Method

- Read the required non-test `lat.md` docs (`weather.md`, `livestock.md`,
  `catalog-domains.md`, `precision-agronomy.md`, plus `environmental-systems.md`)
  and `README.md`.
- Traced every prompt-cited symbol in current `src/`, checking callers with
  `rg`.
- Ran fixed-seed probes: season weather gate, full-year apiary tick, placement
  and harvest/sale, and dispatcher-level tool calls.
- Existing report files in this folder were overwritten; no `prior/` or
  `probes/` directory exists or was modified.
