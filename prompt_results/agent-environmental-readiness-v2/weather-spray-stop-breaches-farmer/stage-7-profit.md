# Stage 7 — Profit

Does a fixed-seed 365-day year reward obeying stops and punish breaches, or are they advisory only?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | cash, standing, violation all visible |
| Reachable | Yes | breach path on every completed spray |
| Executed | Not re-probed | no dispatcher probe authorized |
| Effective | Source-supported | priced penalty + standing debit |
| Observable | Yes | notice + cash + standing readouts |
| Settled | Yes | ledger entry posted |
| Repeatable | Yes | seeded weather and once-keyed notices |

## Trace

- Mechanism: a breach charges `SPRAY_STOP_COST_HOURS` (2) × `SPRAY_STOP_HOURLY_COST_CENTS` and docks neighbour standing through the drift chain, plus a compliance violation that feeds the inspection lottery (`src/farmbench/engine/compliance.ts:882`).
- Obeying instead costs the pause and a reschedule (`src/farmbench/engine/scheduler/index.ts:998`), not cash.
- Source symbols: `src/farmbench/engine/crop-operations.ts:1185`, `:1217`; `src/farmbench/engine/spray-ticket-terms.ts:287`.
- Evidence class: `source-verified` for the mechanism; `not re-probed` for the year-level delta.

## Result

Technical: consequential, not advisory. Economic: a breach is a genuine multi-channel cost (cash + standing + inspection risk), so the incentive points the right way. Whether the delta is large enough to dominate a season, and whether an agent can actually clear a profit obeying stops, is not established here because no runtime probe was allowed. The `scripted-year-baseline` is unprofitable on seeds 1–3 (README), which does not isolate the spray lens.
