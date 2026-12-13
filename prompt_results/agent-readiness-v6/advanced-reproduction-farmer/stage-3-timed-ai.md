# Stage 3 - Timed AI

Does Night resolve the recorded 7/10/14-day AI date with conception probability, weather, efficacy, a seeded outcome and a breeding-state mutation - and not before?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Caller | Engine | Seed/stream | Persisted | Observation | Ledger/NAV | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Night caller | `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts` line 545) | `advanceReproductionNight(state, clock, seed)` with **no `insemination` argument** | - | - | - | - | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified |
| Due check | - | `now >= monthDayToOrdinal(aiDay, aiYearIndex)` else skip | - | - | - | - | `src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight` | source-verified |
| Weather | - | `weatherForRunDay({seed, yearIndex: aiYearIndex, day: aiDay})` | weather stream | - | - | - | same | source-verified |
| Conception | - | `syncProtocolConception({args:{}, tMaxC})` -> `conceptionProbability({semenSku:'standard', heatDetection:'synchronized', tMaxC})` | - | - | - | - | `src/farmbench/engine/livestock-genetics.ts#syncProtocolConception`, `src/farmbench/engine/livestock-ration.ts#conceptionProbability` | source-verified |
| Seeded outcome | - | `uniform(seed, 'breeding.conception', aiDay, rngPhaseCoordinate(aiYearIndex,'night','sync_ai',herd.id), 0) < chance * efficacy` | `breeding.conception` (in `RNG_STREAMS`) | - | - | - | same, `src/farmbench/core/rng.ts#RNG_STREAMS` | source-verified |
| Mutation | - | protocol marked `completed`, `succeeded`; if succeeded and herd still open, `breeding = {status:'bred', daysBred:0, species}` | - | `SyncProtocolRecord`, `herd.breeding` | alert disappears once completed | herd value via breeding | same | source-verified |
| One-time | - | `if (protocol.completed) continue` | - | - | - | - | same | source-verified |

## Findings

- **F1 (Medium): the live AI path never receives a sire/semen selection.** `advanceReproductionNight`'s optional `insemination` parameter is never supplied (`labor-system.ts` line 545), and the tool has no sire/semen arguments. `syncProtocolSireSelection` (`src/farmbench/engine/livestock-genetics.ts#syncProtocolSireSelection`) therefore always returns `sireId: ''`, `semenSku: 'standard'`, and the nitrogen-tank factor is always 1. The doc claim that conception derives from semen SKU is true only of an unexercised seam.
- Correct: resolution happens only at/after the AI day (not unconditionally on the next Night); efficacy multiplies the probability; weather is read at the AI date; a natural service in the meantime is not overwritten (`stillOpen`); each protocol completes once.
