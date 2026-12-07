# Stage 2 — Deadline

Are `WINTERISATION_DEADLINE_DAY` and `winterisationStatus` real and enforced?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `dueDay` in status tool (`infrastructure.ts:549`, `576`) |
| Reachable | Yes | consumed by the Night burst check (`agronomy-field-weather.ts:263-272`) |
| Executed | Yes | `overdue = !winterised && day > 280` (`src/farmbench/engine/water-rights.ts:970-974`) |
| Effective | Yes | burst requires `overdue` (`water-rights.ts:998`) |
| Observable | Yes | `get_winterisation_status`, alert |
| Settled/durable | Yes | read from persisted `winterisedYearIndex`/`winterisedDay` |
| Repeatable/economical | Yes | deterministic |

## Trace

- `WINTERISATION_DEADLINE_DAY = 280` (`water-rights.ts:927`).
- `winterisationStatus` marks winterised when the stamp is for the current or a later year and the
  stamped day is not in the future (`water-rights.ts:965-969`).
- Enforcement: `burstPipeOutcome` returns failure only when `!winterised && overdue && coldSnap`
  (`water-rights.ts:998`).
- The Night caller passes `overdue` from `winterisationStatus` (`agronomy-field-weather.ts:263-279`).

## What works

The deadline is a real gate, not a label: no burst can occur before day 280 or after a valid
winterisation stamp.

## What is broken or missing

The window is tracked per crop year via persisted stamps; no defect found. (A future-year stamp
suppresses the check; see F-50-L1.)

## Source symbols

`src/farmbench/engine/water-rights.ts#WINTERISATION_DEADLINE_DAY`,
`src/farmbench/engine/water-rights.ts#winterisationStatus`. Evidence class: source-verified.
