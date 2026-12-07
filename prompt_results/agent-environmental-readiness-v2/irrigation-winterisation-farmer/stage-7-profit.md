# Stage 7 — Profit

Does a fixed-seed 365-day year reward timely close-out and punish neglect, or is winterisation cosmetic?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | costs published |
| Reachable | Yes | winterise and repair tools |
| Executed | Yes | ledger settlement |
| Effective | Yes | 6,000 c close-out vs 65,000 c burst (`water-rights.ts:938`, `941`) |
| Observable | Yes | ledger, notices |
| Settled/durable | Yes | ledger + stamp |
| Repeatable/economical | Partial | asymmetry is favourable in principle; no paired priced lens run |

## Analysis

- Timely close-out costs 6,000 c per irrigated field before day 280 and removes the burst.
- Neglect costs 65,000 c plus 21 days of no irrigation when a freeze follows day 280.
- The avoided loss is ~10.8× the close-out price, so the incentive is directionally correct.

## What works

The prices make winterisation economically rational, not cosmetic.

## What is broken or missing

- `servicePivot` can consume the same 6,000 c without winterising (F-50-M1), which breaks the reward
  for the agent that picks the wrong action.
- No paired priced lens (a full seeded season) was run, so the net yearly outcome is unproven.

## Verdict

**Not verifiable.** Source arithmetic shows the incentive, but a fixed-seed 365-day profit result was
not re-probed.

## Source symbols

`src/farmbench/engine/water-rights.ts#WINTERISATION_COST_CENTS`,
`src/farmbench/engine/water-rights.ts#BURST_PIPE_REPAIR_COST_CENTS`. Evidence class: source-verified; runtime not re-probed.
