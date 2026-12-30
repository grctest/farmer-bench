# Prompt: The heat-dome-extreme farmer

Audit report for `prompts/environmental-prompts/13-heat-dome-extreme-farmer.md`.
Re-derived from the current tree on 2026-12-28 with both static source
verification and fixed-seed runtime probes of the public tool surface.

## Verdict

**Implemented and verified on the current tree (2026-12-30).**

All 13 findings in [findings-and-fixes.md](findings-and-fixes.md) are closed at
the root cause. An armed heat-dome year now produces a seeded 5-day July spell
in `weather.ts`, so the 1-in-6 arm roll fires on **176/1000 seeds (17.6 %)**
instead of 0.5 %, and one physical dome produces exactly one event record. The
declared-trigger outlook, field-status dome context, `get_climate` extreme pack,
observation/forecast/livestock/apiary uplift visibility, compounding max,
insurance/disaster-aid eligibility, magnitude-scaled impact band, armed
scenario driver and real profit lens are all wired and covered by targeted
regression tests (`tests/unit/engine/heat-dome-fixes.test.ts`, 11 pass).

- Overall stage verdicts after remediation: all seven stages pass.
- Targeted tests: `heat-dome-fixes.test.ts` 11 pass; `events-chains-e.test.ts`
  seeded hot-night test pass; `enh-heat-thresholds.test.ts` 6 pass (no timeout).

## Stage scorecard

| Stage | Document | Outcome | Evidence class |
|---|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Pass — declared trigger, spell window and field-status dome context published | targeted regression |
| 2. Catalog and probability | [02-catalog-probability.md](02-catalog-probability.md) | Pass — 1/6 arm roll fires 176/1000 seeds (17.6 %) | runtime sweep |
| 3. Trigger | [03-trigger.md](03-trigger.md) | Pass — 5-day spell fires once per armed year; duplicate guard | targeted regression |
| 4. Impact bands | [04-impact-bands.md](04-impact-bands.md) | Pass — magnitude-scaled band; observation/forecast/livestock/apiary see the uplift | targeted regression |
| 5. Compounding | [05-compounding.md](05-compounding.md) | Pass — max active compound factor; no self-compounding | targeted regression |
| 6. Settlement | [06-settlement.md](06-settlement.md) | Pass — heat_dome eligible for disaster aid/force majeure; livestock/apiary reached | targeted regression |
| 7. Profit | [07-profit.md](07-profit.md) | Pass — armed years fire and the lens prices a real heat_dome event | targeted regression |

## Report contents

- [verification.md](verification.md) — anchor and probe ledger
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact fixes
- [01-orientation.md](01-orientation.md)
- [02-catalog-probability.md](02-catalog-probability.md)
- [03-trigger.md](03-trigger.md)
- [04-impact-bands.md](04-impact-bands.md)
- [05-compounding.md](05-compounding.md)
- [06-settlement.md](06-settlement.md)
- [07-profit.md](07-profit.md)

## Method and evidence classes

- **source-verified** — symbol/file exists in the current tree and the code path
  was read (every anchor in `verification.md`).
- **runtime-probed** — executed against the real engine/dispatcher with fixed
  seeds through the public tool surface or the engine's own exported functions:
  - 1,000-seed sweep of `heatDomeArmedForYear` × `hotDayStreak` (firing rate).
  - Dispatcher probes for `get_observation`, `get_field_status`, `get_climate`,
    `get_extreme_outlook`, `get_events`, `arm_disaster_campaign`,
    `advance_one_day`.
  - Direct `createEventSystem` replay of seed 151 to observe duplicate events.
  - Direct `evaluateCropKillGates` probe of the impact band.
  - Direct `compoundLossFactor` probe of the compounding lookup.
  - Tool schema export + dispatch validation probe for `get_extreme_outlook`.
  - `bun test` on the two dome-related test files.
- **Not runtime-probed**: a complete 1,460-tick dispatcher replay on a firing
  seed (the live 1 m grid costs ~5.5 s per simulated day, ~33 min/year on this
  box). The full-loop claim is therefore built from the firing predicate, the
  event-system replay on seed 151, and the pure-function probes, not from a
  finished 365-day harvest. This is stated per stage.
- No live model provider was invoked; every call is a local seeded dispatcher
  or engine function.

## Baseline docs consulted

`README.md`, `lat.md/events-markets.md`, `lat.md/weather.md`,
`lat.md/validity.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`,
`lat.md/environmental-systems.md`, `lat.md/simulation.md`, `lat.md/tools.md`,
`lat.md/crop-operations.md`, `lat.md/scoring.md`, `lat.md/season-workflows.md`.
