# Stage 5 — Repair cost

Is `BURST_PIPE_REPAIR_COST_CENTS` really charged and settled?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `burstRepairCostCents` in status (`infrastructure.ts:550`) |
| Reachable | Yes | Night settlement and `repair_burst_pipe` |
| Executed | Yes | `settleAgronomyCharges` posts the burst ledger entry (`src/farmbench/engine/agronomy-charges.ts:29-63`) |
| Effective | Yes | 65,000 c debited to `repairs`, cash credited (`agronomy-charges.ts:47-62`) |
| Observable | Yes | ledger + notice |
| Settled/durable | Yes | balanced double entry; `burstCostPosted` prevents double charge (`infrastructure.ts:631-665`) |
| Repeatable/economical | Yes | once per burst |

## Trace

- `BURST_PIPE_REPAIR_COST_CENTS = 65_000` (`water-rights.ts:941`).
- Night: `settleAgronomyCharges` maps records through `burstPipeOutcome` (or the stored cost) and sums
  via `totalBurstRepairCostCents` (`agronomy-charges.ts:29-43`).
- Repair tool: if the Night already posted (`burstCostPosted === true`) it clears the stamp without a
  second charge; otherwise it posts the same engine-derived cost (`infrastructure.ts:631-689`).

## What works

The repair bill is genuinely charged, once, from a single cost authority, and the double-charge guard
is explicit in both the Night marker and the tool.

## What is broken or missing

None found.

## Source symbols

`src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges`,
`src/farmbench/tools/registry/infrastructure.ts#repair_burst_pipe`. Evidence class: source-verified.
