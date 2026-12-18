# Stage 04 — Weather and thermal conditions (good and bad)

**Verdict: partially functional.** Heat, humidity and flystrike are real, seeded and consequential for sheep, and shearing measurably relieves them. But the sheep gets no forward heat-window alert, so the agent is not told to shear or shelter before the event (SHEEP-05).

Context: seed `farmbench`, ruleset `realism_v1`, detail `individual`, opening `standard`, horizon 365 days. No runtime probe.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Heat intake slides from 32 °C (0.95) to 38 °C (0.7 floor), humidity compounds it, ventilation/density/water adjust | source-verified | `src/farmbench/engine/livestock-ration.ts:920-992` |
| Sheep heat-recovery share is 0.5 when shorn | source-verified | `livestock-ration.ts:994-1058` |
| The husbandry path reads the seeded day's tMax, tMin, precip and relative humidity | source-verified | `src/farmbench/engine/livestock-husbandry.ts:196-240` |
| Flystrike is not opt-in: hot ruminant season forces the discipline path | source-verified | `livestock-husbandry.ts:241-270` |
| Sheep strike band is 0.4 health/day with 0.001 mortality; shorn is 0.15 with 0 mortality | source-verified | `livestock-husbandry.ts:735-759, 873-892` |
| Wet bedding in freezing weather costs health for bedding-sensitive species | source-verified | `livestock-husbandry.ts:794-816, 584-594` |
| Heat-window alerts exist for layers, broilers and feedlot, not sheep | source-verified | `src/farmbench/engine/observe-alerts.ts:1725-1748, 3103-3157` |
| Shorn sheep are relieved; shear stamp does not relieve cattle | committed-artifact | `tests/unit/entity-readiness/animals-sheep.test.ts:318-375` |
| Humidity reaches the intake curve | committed-artifact | `tests/unit/entity-readiness/animals-sheep.test.ts:409-421` |

## End-to-end trace

- **Exposed.** Weather is published through observation; `manage_livestock action:shelter` and `microclimate` set shelter/brooder/airflow; `husbandry_task shear` and `shear_wool` take the fleece.
- **Reachable.** Sheep can be shorn once per year; shelter kind can be set on the herd.
- **Executed.** `createLivestockSystem` resolves `runWx` once (`livestock.ts:426-431`) and passes it into `advanceHerdForTick` → `herdDiscipline` → `heatFactorForHerd` and `programmePenalties`.
- **Effective.** Heat factor multiplies gain and yield; strike adds health and mortality; shear relief recovers half the lost intake and cuts the strike band from 0.4 to 0.15.
- **Observable and recoverable.** Observation publishes heat and the wool state; the missing part is the forward warning for sheep.
- **Settled and durable.** Weather is seed-addressed per day and replays identically; the shear stamp persists.
- **Repeatable and economical.** Same seed reproduces the same hot days.

## Findings

### SHEEP-05 (Medium) — no sheep heat-window or shear opportunity alert

`observe-alerts.ts` publishes forward heat windows for layers ("prepare shelter and ventilation before egg output falls", lines 1725-1748), broilers (3103-3131) and feedlot ("prepare shade and water", 3131-3157). Sheep have the highest strike band of any species (0.4 vs 0.2) and the largest shear-relief share (0.5), yet there is no sheep heat alert and no opportunity telling the agent to shear before the hot window. `grep` over `observe-alerts.ts` for `shear`/`fly` returns nothing; the only sheep-specific alert is the mineral warning.

Fix: add a sheep branch alongside the existing heat-window alert with `enablingTool: manage_livestock` (action `shelter`) and a companion `husbandry_task action:shear` opportunity when the flock is unshorn in season.
Positive scenario: a forecast ≥ 32 °C with an unshorn flock raises the alert and shearing lowers the next day's heat factor. Negative scenario: a shorn flock or a mild forecast raises nothing.

### Seasonal and drought notes

- **Seasonality is real:** the fly penalty keys on `isFlySeason(tMaxC ≥ 27)` and the day's weather, not a cosmetic label.
- **Wool quality is affected indirectly:** the fleece grade reads health and days since shear (`livestock-husbandry.ts:1943-1972`), so a struck, sick flock grades lower.
- **Drought:** the pasture path applies a drought forage factor (`livestock.ts:469-485`); hay itself is purchased, so "drought empties the hay budget" is only indirect and is not separately enforced.
