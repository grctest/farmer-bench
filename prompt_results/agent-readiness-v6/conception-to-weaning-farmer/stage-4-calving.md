# Stage 4 — Calving

Target run context: seed `1`, ruleset `realism_v1`, opening scenario
`buildStartingState`, horizon 365 days. Evidence class: **source-verified**;
no runtime probe.

## Scope

Trace sire/dam dystocia risk, `manage_livestock action=assist_birth` methods
`jack|vet|section`, the final-week assist window, fees, calf loss, dam health,
birth records and recovery. Verify unassisted calving uses the same persisted
risk inputs and that alerts arrive before the assist window closes.

## Evidence matrix

| Requirement | Public tool/action + schema | Registration / availability | Handler | Engine mutation | Night/scheduler caller | Persisted state / invariants | Observation/alert | Evidence |
|---|---|---|---|---|---|---|---|---|
| Dystocia risk inputs | `get_herd_status.dystociaRisk` | foundation order 130 | `herdStatus` → `damSideDystociaRisk` | `src/farmbench/engine/care.ts#damSideDystociaRisk`: sire weight known → routine/0; else condition<2 / >4, health<70, missing weight accumulate 0.1–0.35 | — | read-only | `dystociaRisk` object + `CALVING_RISK` alert (`enablingTool: manage_livestock`, `requires: assist_birth`) | source-verified |
| Risk math | `manage_livestock action=breed` response `dystociaSeverity` | order 81 | `breedLivestock` → `dystociaRisk({speciesId, sireBirthWeightKg, damWeightKg})` | `src/farmbench/engine/livestock-ration.ts#dystociaRisk`: routine at ratio <0.07, watch 0.07–0.09, severe ≥0.09; `assistedProbability` 0.08/0.3/0.65; `jackLossProbability` 0.02/0.1/0.3 | — | `breedingInputs.sireBirthWeightKg` persisted | advisory note | source-verified |
| Unassisted calving uses the same risk | Night tick | — | — | `advanceHerdForTick` builds `damRisk = damSideDystociaRisk(herd)` when no sire weight, `herdWithDamSideWeight` synthesizes a sire weight + dam weight, then `src/farmbench/engine/livestock-husbandry.ts#dystociaAtCalving` calls the same `dystociaRisk`; seeded draw `uniform('livestock', day, ... 'dystocia', herd.id)`; `calfLost` removes the calf and dam health −10, else −5; emits `DYSTOCIA` notice | Night tick | `head`/`newbornHead` kept/deleted; `death` movement for lost calf; `birth` movement otherwise; `advanceHerdDetail` applies stillborn | `DYSTOCIA` notice; `herd.healthPct` drops | source-verified |
| Assisted birth | `manage_livestock action=assist_birth` (`method: jack\|vet\|section`, optional `operatorId`) | order 81; phase `M/A/E`; `assist_birth` and `parturition` are both in `MANAGE_LIVESTOCK_ACTIONS`; `parturition` description maps to a separate handler | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#assistBirthLivestock` | Refuses unless `breeding.status==='bred'` and `daysBred >= gestationDays - 7`; `FEE_CENTS` jack 3000 / vet 12000 / section 35000; `section` saves calf, dam −5; `jack` on non-routine draws loss (`risk.jackLossProbability*(2-operatorSkill)`) → `DYSTOCIA_LOSS`, dam −8; `operatorSkill` from `routineOperatorSkill(state, operatorId)`; posts `veterinary`/`cash`; sets `daysSinceBirth: 0`, `newbornHead: 1`, clears breeding, calls `recordHerdBirth` (adds `COLOSTRUM_LITRES_PER_CALF`) | direct tool call | `ledger`/`finance.cashCents`; `breeding`; `birth`/`death` movement; `colostrum`; ET donor cleared | response code `DYSTOCIA_LOSS` or `OK`; `colostrum` status readback | source-verified |
| Assist window alert | — | — | — | No alert fires at the 7-day assist window. The `calving:` alert fires at ≤14 days and resolves to `get_herd_status`; `CALVING_RISK` appears only while the sire weight is unknown. The actionable `assist_birth` verb appears only inside `get_herd_status.alerts[].requires`. | — | — | No "assist window open" alert | source-verified (**F-08**) |
| Manual `parturition` path | `manage_livestock action=parturition\|calving` | same | `parturitionLivestock` | Refuses until `daysBred >= gestationDays`; applies litter and `daysSinceBirth: 0`, `newbornHead: litter`; no dystocia roll | direct call | — | — | source-verified (asymmetry with unassisted Night calving) |
| Unassisted calving age/clock | — | — | — | **Unassisted `advanceHerdGestation` does not stamp `daysSinceBirth`** and the tick's `nextDaysSinceBirth` only increments an existing value; `advanceHerdForTick` records the birth date only on `colostrum.lastBirth*`. Manual `parturition`/`assist_birth` do stamp `daysSinceBirth: 0`. | Night | after unassisted calving `daysSinceBirth` stays undefined (standard purchased cow/sheep) or the dam's mature age | `get_herd_status.daysSinceBirth` and `growth_curve` reflect the wrong clock | source-verified (**F-01**) |

## Alerts timing

The only pre-calving alerts are the 14-day `calving:` alert and the
sire-unknown `CALVING_RISK` alert. Neither fires at the 7-day assist boundary.
An agent can still discover `calvingDue` from `get_observation` and the verb
from the `requires: assist_birth` hint, but there is no explicit deadline
notification (F-08).

## Functional gates

| Gate | Result |
|---|---|
| Exposed | yes — `assist_birth` in `MANAGE_LIVESTOCK_ACTIONS` and handler table; `parturition` is separate |
| Reachable | yes — final-week window gate; fees from cash; operator skill from state |
| Executed | yes (source) — fee posting, birth record, movement, colostrum reserve |
| Effective | yes — calf surviving/lost and dam health change persisted state |
| Observable and recoverable | partial — risk visible; no assist-window alert; unassisted calving corrupts the young-stock age for the next stage (F-01) |
| Settled and durable | yes — ledger posts once; `appendHerdMovement` records birth/death; invariants run |
| Repeatable | yes — after recovery the dam is open again (but the rebreeding clock is the same wrong field, F-01) |
