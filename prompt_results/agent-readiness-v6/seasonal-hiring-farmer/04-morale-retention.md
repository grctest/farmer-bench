# Stage 4 - Morale and retention

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Partially functional.** Morale, quit rolls and payable wages on resignation
are real and Night-driven. But housing is a free morale lever, and the
schedule tool resets time off when the caller only wanted to change housing or
shift.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `set_worker_schedule` | order ~47.3, M/A/E | labor entry | shift, time off, housing | - | worker record | - | - | `src/farmbench/tools/registry/labor.ts:959-1042` | source-verified |
| Exposed | `get_worker_performance` | labor-performance group | report | none | - | seams | morale/fatigue readout | - | `tools/registry/labor-performance.ts:111` | source-verified |
| Executed | morale target | - | `jobSatisfaction` | morale moves 20% to target | Night | `worker.morale` | - | - | `labor-system.ts:795-815` | source-verified |
| Executed | bands | - | `moraleBand` | none | - | - | readout | - | `crew-morale.ts:6-11` | source-verified |
| Executed | quit roll | - | `resignationRisk` | employed=false | Night if morale <= 15 | `resignedDay`, wages payable | `WORKER_QUIT` notice | accrued wages payable | `labor-system.ts:96-98, 898-925`; `crew-morale.ts:13-16` | source-verified |
| Effective | injury/illness | - | `rollInjury`, `rollWorkerIllness` | unavailable hand | Night | injury/illness stamps | notices | comp claim | `labor-system.ts:824-895` | source-verified |
| Observable | alerts | `get_observation` | - | - | - | - | crew hint, notices | - | `observe.ts#buildObservation` | source-verified |

## Trace

- Night recomputes satisfaction from fatigue, stress and pay lateness, adds
  `-20` below the provisional wage floor and `-10` when housing is `none`,
  then moves morale 20% toward that target (`labor-system.ts:795-815`).
- A quit is rolled only when morale <= 15, with probability
  `max(0.05, resignationRisk(fatigue, latePay))` on the `labor` stream keyed
  by worker, day and phase (`labor-system.ts:96-98, 898-925`). The notice id
  is unique per worker/year/day, and the message states that accrued wages
  remain payable; `wagesPayableCents` is untouched.
- `set_worker_schedule` writes `shiftHours`, `timeOffDays` and `housing`
  (`labor.ts:974-1035`), and housing feeds the morale target above.

## Findings

- **SH-06 (Medium).** `housing: 'provided'` removes the 10-point morale
  penalty at no ledger cost - no housing asset, capacity or expense is
  charged (`labor.ts:1000-1035`; `labor-system.ts:803-806`). Fix: price
  housing (a per-hand cost or a structure requirement) before it affects
  morale.
- **SH-07 (Low).** Omitting `timeOffDays` defaults to 0 and silently clears an
  approved leave (`labor.ts:966, 1025`). Fix: keep the prior value when the
  argument is absent.
- **SH-08 (Low).** Quit odds are floored at 5% once morale is at or below 15;
  the late-pay surcharge only matters through that floor
  (`labor-system.ts:903-910`). Documented behaviour, but the retention lever
  is coarser than the morale bands suggest.
