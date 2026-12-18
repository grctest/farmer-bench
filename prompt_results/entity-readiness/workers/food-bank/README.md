# Food-bank donation entity audit (`neighbour-foodbank`)

Re-run of the single-stakeholder FarmBench individual-entity audit under the persona of an AI agent playing a 365-day season that must decide what to do with produce it cannot sell. Scope is the Milltown Food Bank as a **working counterparty and non-cash donation outlet only**; the no-home-life boundary is respected and is not a gap.

- Fixed seed: `farmbench-audit-foodbank-01` (recorded persona seed from the prior packet; not re-probed).
- Ruleset: `standard` (`configId: 'standard'` in `src/farmbench/engine/scenario.ts#buildStartingState`).
- Opening scenario: default home-place farm; `neighbour-foodbank` is seeded from the community catalog at opening, food-bank intake seam opens on the first donation (`FoodBankIntakeState` is optional at opening).
- Horizon: 365 crop days, four interactive phases per day (1,460 ticks).
- Method: **source-only** audit. No dispatcher probe, no `bun test`, no live model provider. Claims are labelled `source-verified`, `committed-artifact`, `runtime-probed`, or `historical`. Source-derived arithmetic is used only to establish an impossibility, never to claim runtime success.

## Overall verdict

- **Technical support: Partially functional.** The food-bank identity, safety gate, replay guard and NAV neutralization are intact and live. However the donation handler ignores the schema-admitted `productId` alias (a product gift can fall into the cash branch), a lot reserved for a pending haul or crop-share settlement can be donated, and donation receipts are appended without bound against a hard 10,000-row invariant — an agent-driven harness-crash path.
- **Economic result: Not established.** A product gift posts no cash and no receivable and is NAV-neutral by design; a cash gift is a genuine `charity` cash debit, not a mint. Donation standing is conduct-only (no downstream price effect). Outlet profitability cannot be inferred from one seed or the scripted reference, and no runtime season was re-probed.

## Finding counts

| Severity | Count |
|---|---|
| Critical | 1 |
| High | 2 |
| Medium | 1 |
| Low | 4 |
| Resolved since prior audit | 6 |

## Documents (one per section-3 food-bank stage)

| # | Stage | Document | Result |
|---|---|---|---|
| 1 | Identity, role and reachability | [01-identity-and-reachability.md](01-identity-and-reachability.md) | Fully functional (source-verified) |
| 2 | Best and worst conditions and donation assignment | [02-conditions-and-assignment.md](02-conditions-and-assignment.md) | Partially functional |
| 3 | Standing as the gating credential, and reputation | [03-standing-and-reputation.md](03-standing-and-reputation.md) | Fully functional (source-verified) |
| 4 | Scheduling, capacity and intake limits | [04-scheduling-and-capacity.md](04-scheduling-and-capacity.md) | Partially functional |
| 5 | Task assignment, review and delegation | [05-assignment-and-delegation.md](05-assignment-and-delegation.md) | Partially functional |
| 6 | Payroll analogue: no cash, only standing | [06-no-cash-only-standing.md](06-no-cash-only-standing.md) | Fully functional (source-verified) |
| 7 | Safety, food-safety and traceability | [07-safety-and-traceability.md](07-safety-and-traceability.md) | Fully functional (source-verified) |
| 8 | Performance, coaching and autonomy | [08-performance-and-autonomy.md](08-performance-and-autonomy.md) | Fully functional (source-verified) |
| 9 | Specific duty: unsellable but sound produce | [09-unsellable-but-sound.md](09-unsellable-but-sound.md) | Partially functional |
| 10 | Interaction with sale channels and the false-sale guard | [10-sale-channel-interaction.md](10-sale-channel-interaction.md) | Partially functional |
| 11 | Failure modes | [11-failure-modes.md](11-failure-modes.md) | Partially functional |
| 12 | Economics, invariants and repeatability | [12-economics-invariants-repeatability.md](12-economics-invariants-repeatability.md) | Not verifiable at runtime |
| 13 | Donation record durability across ticks | [13-record-durability.md](13-record-durability.md) | Partially functional |

## Retained seven-gate roll-ups (prior-packet index)

The prior packet used seven gate-named files. They are retained and refreshed to be consistent with the 13-stage audit above; they are roll-ups, not additional stages.

| Gate | Document | Result |
|---|---|---|
| Exposed | [01-exposed.md](01-exposed.md) | Pass |
| Reachable | [02-reachable.md](02-reachable.md) | Pass |
| Executed | [03-executed.md](03-executed.md) | Partial |
| Effective | [04-effective.md](04-effective.md) | Partial |
| Observable and recoverable | [05-observable-recoverable.md](05-observable-recoverable.md) | Partial |
| Settled and durable | [06-settled-durable.md](06-settled-durable.md) | Partial |
| Repeatable and economical | [07-repeatable-economical.md](07-repeatable-economical.md) | Not verifiable at runtime |

Findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md). Method and evidence labels: [verification.md](verification.md).
