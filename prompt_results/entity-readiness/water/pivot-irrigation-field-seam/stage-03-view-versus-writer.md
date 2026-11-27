# Stage 03 — View versus writer

**Gate bottom line:** PASS (prompt premise stale).

Read the whole loop as: the machine, the right and the field are three independent state authorities that must agree at both booking and settlement.

## Trace

- **Exposed** — `get_field_status` (`observability.ts:435`) publishes `fieldWaterBudget` from the view at `:560`.
- **Reachable** — Read is available in every phase; no enabling tool needed.
- **Executed** — `fieldWaterBudgetView:1417-1477` reduces rights and irrigation events and attaches window/winterisation advice.
- **Effective** — Reader mutates nothing; `applyIrrigateCompletion:1267-1303` is the field-water writer and also writes VRI zones.
- **Observable** — Rights, used/remaining ML, well capacity and last irrigation are published.
- **Settled** — No ledger interaction from the reader.
- **Repeatable** — The prompt's 'no live caller' premise is stale — SF-03.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| View is live but read-only | `observability.ts:560; water-rights.ts:1417-1477` | source-verified | PASS |
| Writer is unique | `water-rights.ts#applyIrrigateCompletion:1267-1303` | source-verified | PASS |

## Findings raised in this stage

- **SF-03 (Low)** — The read-only budget view is now live, so the prompt's "no live caller" premise is stale See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
