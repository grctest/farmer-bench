# Stage 03 — View versus writer

**Gate bottom line:** PASS (prompt premise stale)

machine, right and field are three independent state authorities that must agree at booking and settlement.

## Trace

- **Exposed** — `get_field_status` (`observability.ts:438`) publishes `fieldWaterBudget` from the live view at `:566`.
- **Reachable** — The read is available in every phase with no enabling tool.
- **Executed** — `fieldWaterBudgetView` (`water-rights.ts:1417`) reduces persisted rights and irrigation events and attaches window/winterisation advice.
- **Effective** — The reader mutates nothing; `applyIrrigateCompletion` is the sole field-water writer and also writes VRI zones.
- **Observable** — Rights, used/remaining ML, well capacity and last irrigation are published.
- **Settled** — No ledger interaction from the reader.
- **Repeatable** — The prompt's 'no live caller' premise is stale — SF-03.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| View is live but read-only | `observability.ts:566; water-rights.ts:1417` | source-verified | PASS |
| Writer is unique | `water-rights.ts#applyIrrigateCompletion` | source-verified | PASS |

## Findings raised in this stage

- **SF-03 (Low)** — the read-only budget view is now live, so the prompt's 'no live caller' premise is stale. See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
