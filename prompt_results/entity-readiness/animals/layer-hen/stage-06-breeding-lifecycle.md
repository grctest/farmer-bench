# Stage 6 - Breeding and lifecycle timing, including too early and too late

**Entity:** `layer`. **Scenario:** 60 hens, seed `farmer-seed-11`, `realism_v1`, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Partially functional.** The 21-day incubator, placement, pullet rearing, photoperiod, molt and 540-day calibrated horizon are real and reachable, but registration is a strict lay penalty (L-F01), and the 2.0 kg curve differs from the prompt's 1.8 kg claim (L-F06).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `manage_poultry` actions include register, set eggs, place, light, molt, status; `buy_livestock` buys mature hens. |
| Reachable | PASS | `register_poultry_detail` opts in; `setIncubatorEggs` charges 120c/egg; `placeChicks` checks housing capacity. |
| Executed | PASS | Night drivers `advanceHatcheryNight` and `advanceLayerProgramNight` are called from `labor-system.ts`; `layerProductionFactor` is called by the tick and observation. |
| Effective | PARTIAL | Incubation 21 days, rearing 126 days, molt 45 days all gate state; but the production multiplier is ≤1 and only applies when registered, so the lifecycle cannot increase eggs over the unregistered baseline. |
| Observable | PASS | `poultryFlockObservation` publishes photoperiod hours, days-to-molt, molt recovery and next actions. |
| Settled / durable | PASS | Batches persist in `poultryCycle`; `assertPoultryState` bounds batches, ids, phases and broiler age stamp. |
| Repeatable | PASS | Terminal batches are compacted so the 12-batch cap cannot lock forever. |

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Register | `manage_poultry action=register` | layer/broiler herd | `registerPoultryCycle` | seeds a laying batch backdated 126 d with `ageOffsetDays` | n/a | `herd.poultryCycle` | status | none | `poultry.ts#registerPoultryCycle` | source-verified |
| Incubate | `setIncubatorEggs {eggs}` | registered cycle | `setIncubatorEggs` | charges 120c/egg, appends incubating batches | n/a | batches <= 12, <= 500 eggs each | expected placement days | cash debit | `poultry.ts#setIncubatorEggs` | source-verified |
| Hatch | Night | incubating batch | `advanceHatcheryNight` | seeded fertility/contamination -> hatched, phase rearing/finish | `labor-system.ts` | `hatchYearIndex/Day` | `HATCH_COMPLETE` notice | none | `poultry.ts#advanceHatcheryNight` | source-verified |
| Place | `manage_poultry action=place {batchId}` | reared batch | `placeChicks` | `head += hatched`, broiler age stamp 0 | n/a | housing capacity; broiler `daysSinceBirth` invariant | placement data | none | `poultry.ts#placeChicks` | source-verified |
| Rear / lay | Night | placed batch | `advanceLayerProgramNight` | rearing -> laying at 126 d (layers), finish at 63 d (broilers); molt recovery at 45 d | `labor-system.ts` | phases, shell quality | `poultryFlockObservation` | none | `poultry.ts#advanceLayerProgramNight` | source-verified |
| Light | `manage_poultry action=light {hours,batchId?}` | laying/rearing | `setLayerLightProgram` | batch photoperiod 8-18 h | n/a | batch field | status | none | `poultry.ts#setLayerLightProgram` | source-verified |
| Molt | `manage_poultry action=molt {batchId?}` | laying, not molting | `startForcedMolt` | charges 2,500c, stamps molt day, shell -6, `moltCount++` | recovery in Night | batch molt fields | observation days-to-molt | cash debit | `poultry.ts#startForcedMolt` | source-verified |
| Lay factor | Night/day | registered cycle | `layerProductionFactor` | laying head = min(herd.head, batch birds); multiplier from light/age/shell or 0.15 molting | `advanceHerdForTick` | none | observation | egg value | `poultry.ts#layerProductionFactor` | source-verified |

## Findings in this stage

- **L-F01 (High)** - the lifecycle is opt-in and strictly penalizing: `herdSufficiency` only computes `layerCycle` when `poultryCycle !== undefined`, and `productUnitsPerHead` returns the full catalog rate when it is null. Once registered, `layerLayMultiplier` is at most 1 (0.5 light factor at the default 12 h, 0.85-1 age factor, 0.96 shell), and a molting batch is 0.15. Fix and regressions: [findings-and-fixes.md](findings-and-fixes.md#l-f01).
- **L-F06 (Low)** - `SPECIES_GROWTH_CURVES.layer` has `marketWeightKg: 2` and `matureWeightKg: 2` at 126 days; the prompt's 1.8 kg market weight has no source. Fix: [findings-and-fixes.md](findings-and-fixes.md#l-f06).

## Positive evidence

- Incubation is enforced against the calendar (`clock.yearIndex * 365 + day - setOrdinal < INCUBATION_DAYS` returns the batch unchanged).
- Registration backdates the seeded batch so an existing flock is not suppressed for 126 days; the age offset survives the day-1 calendar clamp.
- Forced molt is a priced, timed intervention with a 45-day recovery and a 0.15 production multiplier while molting - a real dip, not a label.
- The incubator cap counts only pipeline batches; terminal batches are compacted with bird totals preserved.
- `survivorsAfterDays` is advisory only: no settlement caller was found, matching the prompt's instruction not to credit it with an actual death or sale.

## Negative evidence / gaps

- A 365-day run starting with a day-old incubator batch cannot reach the end of the 540-day productive horizon; the 540-day horizon spans more than one season. This is a horizon note, not an impossibility: lay begins at day 147 of the run.
- No automatic culling at the 540-day horizon; the spent-hen class starts at 400 days, so an agent that ignores culling keeps an unproductive bird.

## Source arithmetic

- 21 d incubation + 126 d rearing = 147 d to first lay; 365 - 147 = 218 lay days inside one run.
- Molt recovery 45 d fits inside a ~91-day phase and can complete twice in 365 days.
