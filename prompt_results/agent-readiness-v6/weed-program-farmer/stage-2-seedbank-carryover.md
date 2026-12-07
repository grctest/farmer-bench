# Stage 2 - Seedbank and carryover

Night advancement of the weed seedbank and herbicide carryover, including units
and persistence across the year boundary.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | pass | Seedbank and carryover are read in field status and scouting. |
| Reachable | pass | Both evolve every agronomy Night tick. |
| Executed | pass | `advanceWeedSeedbank` (`src/farmbench/engine/agronomy.ts:1425`) and `decayHerbicideCarryover` (`:1437`) are called. |
| Effective | partial | Control drawdown is unreachable: the Night caller always passes `controlled: false` (`:1431`). |
| Observable/recoverable | pass | Projection and carryover notice are published. |
| Settled/durable | pass | Values persist on the field across years. |
| Repeatable/economical | partial | Unit semantics are per-day scaled by ticks, but control never reduces the bank. |

## Trace

- Public tool/action and schema: no direct tool; read through `get_field_status`/scouting.
- Registration/availability: n/a.
- Handler: `src/farmbench/engine/soil.ts#advanceWeedSeedbank` (`:1249`), `#decayHerbicideCarryover` (`:1324`), `#projectWeedSeedbank` (`:1273`).
- Engine mutation: `field.weedSeedbank` and `field.herbicideCarryover` each Night.
- Scheduler/Night caller: `src/farmbench/engine/agronomy.ts:1425-1441`.
- Persisted state/invariants: clamped 0..1 (`soil.ts:1265`, `:1339`).
- Observation/alert: projection (`observability.ts:446`); carryover notice (`observe-alerts.ts:2170`).
- Ledger/NAV: none directly.
- Source symbol: `src/farmbench/engine/soil.ts#advanceWeedSeedbank`.
- Evidence class: source-verified.

## Notes

`advanceWeedSeedbank` grows by `0.06*days` on escape or `0.01*days` otherwise,
then subtracts `0.18` when controlled and `0.05*days` for a cover crop
(`soil.ts:1262-1265`). The Night call passes `controlled: false`
unconditionally, so the 0.18 control term never runs in the live path; a
completed herbicide or mechanical pass only flips `escaped` to false. The
cover-crop term is also scaled by `days = 1/AGRONOMY_TICKS_PER_DAY` while the
control term is not day-scaled - an inconsistency in units if control were ever
passed.
