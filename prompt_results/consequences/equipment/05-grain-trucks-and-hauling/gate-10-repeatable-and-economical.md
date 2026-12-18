# Gate 10 - Repeatable and economical

Run identity: seed 1, standard (`realism_v1`), full observability, baseline,
standard difficulty, pragmatist, 365 days; second-season assertions are
source-derived only. Opening scenario `standard`. No runtime probe.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | second season: haul, buy second truck, repair, settle |
| Registration/availability predicate | unchanged across years; `buy_machine` refuses a new order whose 7-day lead passes day 365 (`LEAD_TIME_EXCEEDS_HORIZON`) |
| Handler | same handlers as gates 1-9 |
| Engine mutation | no year-boundary reset writer (`src/farmbench/engine/clock.ts#advancePhase`) |
| Scheduler/Night caller | same systems; `capacityResourcesForState` recounts serviceable trucks each tick |
| Persisted state | truck condition/hours/fuel/odometer, standing, receivables all persist |
| Observation/alert | year-stamped notices; `get_machinery_status` |
| Recovery action | all paid paths remain available in the next season |
| Buyer/disposal gate | older truck quotes lower through `realisticResaleValueCents` hours/age factors |
| Ledger/NAV settlement | `src/farmbench/engine/scoring.ts#scoreFarmRun` returns holding and forced-liquidation bases |
| Exact source symbol | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun` |
| Evidence class | source-verified (structure); runtime unverified |

## Repeatability checks

- A second season starts with the same persisted truck (no reset), so wear,
  hours, fuel and service stamps carry in. `machineLaidUpForYear` is year-scoped,
  so a prior-year lay-up does not hold a phantom slot.
- The second truck adds exactly one serviceable truck slot after its 7-day lead;
  `DEFAULT_CAPACITY_RESOURCES.trucks = 1` is a fallback only when state has no
  fleet, never a floor.
- No harness fault was found in the source of the year loop: rollover is a pure
  clock step and every system compares absolute day/year indices.
- Guards fail safely: over-cap arrival is refused (`LEAD_TIME_EXCEEDS_HORIZON`),
  over-cap delivery is refused (`SLOT_FULL`), unpaid freight is refused
  (`INSUFFICIENT_FUNDS`), and an unreceipted lot cannot settle
  (`NOT_AT_ELEVATOR`).

## Support cost versus economic viability

Support cost (the benchmark machinery: registration, schema, dispatch, replay
guards) is separate from the farm economics. The haul support is cheap to repeat -
deterministic ids and one ledger post per event. The farm economics are not
healthy by construction: hauling only costs (freight 185c/km/load, 3c/bu handling,
diesel, wear, repair), and grain revenue comes from the separate sale. The second
truck is a 4.5M-cent capital outlay for one extra concurrent slot, which only pays
if harvest throughput is the binding constraint.

## Verdict

**Not verifiable** at runtime (no probe authorized); source structure is
repeatable and shows no year-boundary reset. Economically, hauling remains a cost
centre whose measured costs are distorted by the field-geometry distance basis
(F-05-03) and whose freight can be skipped on one public path (F-05-06).
