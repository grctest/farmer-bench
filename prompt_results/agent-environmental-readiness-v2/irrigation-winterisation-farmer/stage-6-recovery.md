# Stage 6 — Recovery

Does the system work again after repair, or stay broken for the season?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `repair_burst_pipe` (`infrastructure.ts:599-604`) |
| Reachable | Yes | phase `M/A/E` (`:602`) |
| Executed | Yes | clears the stamp via `clearBurstFromField` (`:670-673`) |
| Effective | Yes | `burstActive` becomes false, so `applyBurstFromField` unblocks irrigation (`water-rights.ts:1035-1043`, `1093-1107`) |
| Observable | Yes | `burstActive`/`burstUntilDay` null in status |
| Settled/durable | Yes | stamp and cost-posted marker removed (`water-rights.ts:1051-1058`) |
| Repeatable/economical | Yes | can be called again next year |

## Trace

- `clearBurstFromField` strips `burstUntilDay` and `burstCostPosted` (`water-rights.ts:1051-1058`).
- Irrigation feasibility and settlement both read the single gate
  (`applyBurstFromField`, `water-rights.ts:1093-1107`), so the field is usable again after repair.

## What works

Recovery is real: the physical irrigation block is lifted and the field is not bricked for the season.
The 21-day window also ends on its own even without repair.

## What is broken or missing

None found for recovery. Note the burst notice remains in `state.notices` for the year, so a repaired
but still-unwinterised field will not burst a second time that year; this is documented intent.

## Source symbols

`src/farmbench/engine/water-rights.ts#clearBurstFromField`,
`src/farmbench/engine/water-rights.ts#applyBurstFromField`. Evidence class: source-verified.
