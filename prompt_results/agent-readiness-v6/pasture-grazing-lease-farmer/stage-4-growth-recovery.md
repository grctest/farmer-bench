# Stage 4 — Growth and recovery

Persona question: does rotating off a paddock actually rest it, decay parasites, and recover a degraded ceiling, without an invented public `rest_paddock`?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | rest happens through `rotate_pasture`/Night; no public `rest_paddock` registered |
| Reachable | Pass | vacated paddock identified from herd location |
| Executed | Pass (source-verified) | `restPaddockGrowth` called for the vacated paddock (`housing.ts:659-664`) |
| Effective | Pass (source-verified) | ceiling recovery only after required rest; parasite load decays |
| Observable/recoverable | Pass | rest days visible via status; ceiling persisted |
| Settled/durable | Partial | persisted; year boundary not probed |
| Repeatable/economical | Not verifiable | no probe |

## Trace

- **Tool/schema:** no `rest_paddock` action exists; rest is a side effect of rotation plus the Night pass.
- **Registration/availability:** rotation tools from stage 3.
- **Handler:** `rotate_pasture` rests the vacated paddock (`housing.ts:656-665`).
- **Engine mutation:** `restPaddockGrowth` (`grazing.ts:322`) adds rest days, regrows toward ceiling, raises residual (cap 14), decays parasite load by `PARASITE_DECAY_PER_REST_DAY` (0.95); ceiling recovery only when `restDays > PADDOCK_REST_DAYS_REQUIRED` (21) and below max.
- **Scheduler/Night caller:** `advancePaddocksNight` (`grazing.ts:379`) also increments rest nightly and skips occupied paddocks.
- **Persisted state/invariants:** `forageCeilingKgHa`, `forageCeilingMaxKgHa`, `restDays`, `parasiteLoad` persisted on the paddock.
- **Observation/alert:** status shows rest and forage; `check_rotation` refuses re-entry inside rest.
- **Ledger/NAV:** none.
- **Source symbols:** `restPaddockGrowth`, `restPaddock`, `PARASITE_DECAY_PER_REST_DAY`, `PADDOCK_REST_DAYS_REQUIRED`, `advancePaddocksNight`.
- **Evidence class:** source-verified.

## Notes

Field-level pasture intake (`pastureIntake`) is a separate path from paddock rest growth; they were not observed double-counting in source, but a full tick was not run.
