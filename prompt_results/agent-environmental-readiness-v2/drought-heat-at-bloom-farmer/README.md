# Prompt: The drought-heat-at-bloom farmer

Audit report for `prompts/environmental-prompts/34-drought-heat-at-bloom-farmer.md`.
Re-derived from the current tree on 2026-12-28 with static source verification
and fixed-seed runtime probes of the public tool surface and the exported
engine functions.

## Verdict

**Implemented — the drought → nectar desiccation path and anthesis heat are
live end-to-end for crops, pollination, honey, colony health and contract
settlement; a dry climate regime now supplies drought severity; the apiary and
observation weather resolve heat-dome uplift; pre-loss drought/nectar and
pre-bloom flowering-heat alerts name their enabling tools; the audit seeds
cover a real drought year and a reachable heat dome; and every finding in
[findings-and-fixes.md](findings-and-fixes.md) has a root-cause fix with
targeted test evidence.**

- Technical support: all 9 prompt anchors plus 9 supporting symbols resolve;
  `get_extreme_outlook` accepts `eventId` / `includeDeclaredTrigger`; the
  drought event is desiccating, regime-backed and apiary-aware.
- Economic result: a drought year (regime or event) now cuts nectar, honey,
  colony health and pollination settlement, including the anthesis-heat term;
  the fixed scenario seeds exercise both stress lenses.
- See the **Implementation status** table in
  [findings-and-fixes.md](findings-and-fixes.md) and the targeted command ledger
  in [verification.md](verification.md).

## Stage scorecard

| Stage | Document | Outcome | Evidence class |
|---|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Implemented — `get_climate` resolves the regime pre-tick; `get_extreme_outlook` accepts its documented arguments; pre-loss drought/nectar and pre-bloom heat alerts name enabling tools; `get_field_status` exposes drought and flowering-heat risk | runtime-probed + source-verified |
| 2. Regime application | [02-regime-application.md](02-regime-application.md) | Implemented — a persisted drought regime supplies drought severity so weather and nectar both shift; the fallback multiplier matches the catalog | runtime-probed |
| 3. Nectar desiccation | [03-nectar-desiccation.md](03-nectar-desiccation.md) | Implemented — drought severity desiccates nectar and settlement; the apiary readout and `forage_report` honour drought; the dearth grace fires inside a standard drought; the drought catalog lists the apiary | runtime-probed |
| 4. Anthesis heat | [04-anthesis-heat.md](04-anthesis-heat.md) | Implemented — flowering heat factor reaches pollination, honey, colony health, contract settlement and harvest; heat-dome uplift reaches observation and apiary weather; the kill gate uses `>=` | runtime-probed |
| 5. Pollination contracts | [05-pollination-contracts.md](05-pollination-contracts.md) | Implemented — settlement prices drought regime/event, heat-dome uplift and the target field's anthesis-heat loss; the floor is a published 0.25 constant surfaced in the note and projection | runtime-probed |
| 6. Harvest and grade | [06-harvest-grade.md](06-harvest-grade.md) | Implemented — `manage_bees harvest` mints a graded lot; drought-depressed nectar reaches extractable honey; the phase error names `end_phase`; the whole-pound floor and capacity alert are published | runtime-probed |
| 7. Profit | [07-profit.md](07-profit.md) | Implemented — the `drought-year` scenario seed resolves a drought regime; the audit seed set includes a guaranteed heat dome; reachability rose from 1.5% to 11.0% (29 armed, 22 firing); heat and drought both move apiary cash | runtime-probed + source-verified |

## Report contents

- [verification.md](verification.md) — source-anchor, probe and test ledger
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact fixes
- [01-orientation.md](01-orientation.md)
- [02-regime-application.md](02-regime-application.md)
- [03-nectar-desiccation.md](03-nectar-desiccation.md)
- [04-anthesis-heat.md](04-anthesis-heat.md)
- [05-pollination-contracts.md](05-pollination-contracts.md)
- [06-harvest-grade.md](06-harvest-grade.md)
- [07-profit.md](07-profit.md)

## Method and evidence classes

- **source-verified** — file/symbol resolves in the current tree and the code
  path was read (every anchor in [verification.md](verification.md)).
- **runtime-probed** — executed locally with fixed seeds through the dispatcher
  (`createSession` / `invokeTool`) and the exported engine functions:
  - 200-seed sweep of `climateRegimeForYear`, `heatDomeArmedForYear` and
    `hotDayStreak`; seed `1` full-year drought-event roll.
  - `createRun({ seed: '1' })` dispatcher probes for `get_climate`,
    `get_events`, `get_extreme_outlook`, `get_apiary_quality`,
    `get_field_status`, `arm_disaster_campaign`, `manage_bees` (establish,
    harvest, grade, extraction, forage_report), `end_phase`.
  - Direct apiary tick replays (`createApiarySystem`) over 7, 30 and 240 days
    with/without a `drought` event and a `heat_dome` event.
  - Direct `evaluateCropKillGates` and `floweringHeatYieldFactor` probes.
  - Direct `canonicalPollinationFactor` / `settlementForageIndex` isolates.
  - Contract settlement replay through the real apiary tick.
  - `bun test` on the heat, weather, agronomy and apiary suites.
- **Not runtime-probed**: a full 1,460-tick dispatcher replay (the 1 m grid costs
  ~15 s per day on this box, ~1.5 h/year). The year-level claim rests on a
  240-day engine replay of the apiary system, not a completed dispatcher year.
- No live model provider was invoked.

## Baseline docs consulted

`README.md`, `lat.md/weather.md`, `lat.md/events-markets.md`, `lat.md/crops.md`,
`lat.md/livestock.md`, `lat.md/environmental-systems.md`,
`lat.md/enterprise-economics.md`, `lat.md/simulation.md`, `lat.md/scoring.md`.
