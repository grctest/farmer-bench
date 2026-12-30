# Prompt: The livestock-cold-winter-ration farmer

Audit of `prompts/environmental-prompts/23-livestock-cold-winter-ration-farmer.md`
against the current `src/` and `lat.md/` tree, re-derived on 2026-12-28.

Lens: cold winter, freezing days and wind-chill — whether cold uplifts, winter
rations, winter housing, bedding and cold stress are exposed through the public
tool surface, mutate real state, and settle through the Night tick.

## Verdict

**READY — the winter cold path is wired end to end and the starvation break is fixed.**

All nine findings from this audit (F-01 to F-09) were implemented at the root
cause on 2026-12-30 and are covered by targeted tests:

- Cold uplift no longer starves a correctly fed herd (tolerance in
  `updateLivestock`, ceil draw in `consumeStoredForage`).
- Water heating is explicit: confinement never implies a heated trough, the tick
  and stock-water round share `stockWaterHeated`, and `frozenFraction` persists
  for opening herds.
- Cover days and reserve alerts are climate- and species-aware (resolved day
  weather + winter-ration daily need); `get_observation` and `get_herd_status`
  agree with the tick.
- Cold uplift applies on any freezing day (not only the stored-forage window),
  and is published for every species including monogastrics.
- Dangerous wind-chill now raises a forecast alert, health/mortality carry the
  documented daily band, and forecast points publish `windChillC`/`coldDanger`.
- Bedding shortage affects every `beddingSensitive` species, range herds skip
  bedding, and bedding stock/cover is in the observation with a <3-day alert.
- `get_winter_ration` has a closed schema, accepts/validates `housing`, and
  reflects the billed ice-breaking cost; `grazing.ts` imports cleanly.

See [findings-and-fixes.md](findings-and-fixes.md) "Implementation status" and
[verification.md](verification.md) "Implementation verification" for the exact
targeted commands and results.

## Evidence summary

| Check | Result | Evidence |
|---|---|---|
| Source symbol anchors | 4/4 resolve; 0 zero-caller | source-verified |
| `winterRationForHousing` cold uplift, cold day | beef 13.44 hay + 8.96 silage kg/head/day (+12%) | runtime-probed |
| `winterRationForHousing` cold uplift, spring freeze (day 100, −5 °C) | 0 hay / 0 silage (`winterActive: false`) | runtime-probed |
| `coldStressIndex` / `stressIsDangerous` | −6.3 °C + 11.9 m/s → −16 °C → danger; −1.3 °C + 11.1 m/s → −9 → no danger | runtime-probed |
| Seed-1 winter (days 246–365) | 99 freezing days, 48 dangerous wind-chill days | runtime-probed |
| Winter tick, 10 beef head, 10 t hay + 10 t silage, heater, barn | 9/10 head lost; health 0; first loss day 257 | runtime-probed |
| `updateLivestock` 56 kg reserve vs 56.00000000000001 kg need | health 100 → 97.5 in one tick (`starved`) | runtime-probed |
| `get_observation` winter cover (560 kg, 10 beef) | `feedDaysRemaining: 9.6` vs true winter 2.5 d | runtime-probed |
| `get_herd_status` winter cover | `feedDaysRemaining: 4` (baseline 12 kg/head/day) | runtime-probed |
| `get_observation` alerts for cold-danger wind-chill | none for the herd | runtime-probed |
| `get_winter_ration` for layer/swine/broiler | hay 0 / silage 0; monogastric +20% uplift invisible | runtime-probed |
| Bedding draw (70 head, winter) | 14 kg straw-bedding/tick; 0.75 kg/head/day | runtime-probed |
| Shelter relief, day 276 open vs barn | 0.49 vs 0.005 health penalty/tick; mortality 0.000245 vs 0.0000025 | runtime-probed |
| Full 1,460-tick provider year | not executed (engine ~1.3 s/tick) | — |

## Report contents

- [verification.md](verification.md) — anchors, source/lat references, runtime probes
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [01-orientation.md](01-orientation.md)
- [02-cold-uplift.md](02-cold-uplift.md)
- [03-winter-ration-housing.md](03-winter-ration-housing.md)
- [04-bedding.md](04-bedding.md)
- [05-wind-chill-danger.md](05-wind-chill-danger.md)
- [06-reserves-mortality.md](06-reserves-mortality.md)
- [07-profit.md](07-profit.md)

## Method

- Read the required `lat.md/` design docs (`livestock-systems.md`,
  `community-welfare.md`, `nutrient-herd-detail.md`, `weather.md`,
  `tool-domains.md`, `tool-catalog.md`, and the cross-referenced
  `tool-plumbing.md`/`simulation.md`/`tools.md` sections that describe the
  tick and dispatcher) plus the root `README.md`.
- Source verification against current `src/farmbench/engine/*` and
  `src/farmbench/tools/*` with file/symbol anchors and identifier counts.
- Fixed-seed bun probes (`seed '1'`) through `createRun` / `createSession` /
  `invokeTool` (public dispatcher) and through the same `createLivestockSystem`
  tick function the engine runs, for the winter window (days 246–365).
  No live model provider was invoked.
- Evidence classes used: `source-verified`, `runtime-probed`.
