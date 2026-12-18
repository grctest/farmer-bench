# Cooperative representative entity audit (`neighbour-coop`, `coop_contract` channel)

Re-run of the single-stakeholder FarmBench individual-entity audit under the persona of the Prairie Growers Co-op representative. Scope is the co-op as a **working counterparty and marketing channel** only; the no-home-life boundary is respected and is not a gap.

- Fixed seed: `farmbench-audit-coop-01` (recorded from the prior packet; not re-probed).
- Ruleset: `standard` (`configId: 'standard'` in `src/farmbench/engine/scenario.ts#buildStartingState`).
- Opening scenario: default home-place farm (`buildStartingState`, no co-op membership at opening — `extendedSystems.coop` is undefined).
- Horizon: 365 crop days, four interactive phases per day (1,460 ticks).
- Method: **source-only** audit. No dispatcher probe, no `bun test`, no live model provider. Every claim is labelled `source-verified`, `committed-artifact`, `runtime-probed`, or `historical`. Source-derived arithmetic is used only where it establishes an impossibility, never to claim runtime success.

## Overall verdict

- **Technical support: Partially functional.** The co-op relationship is simulated end to end — catalogue identity, membership, equity, capital calls, patronage, premium delivery, default/write-down, settlement, NAV and invariants all have live callers — but the standing credential is split across three stores, the premium gate does not follow delivery reliability, and several advertised gates (booking, crop list/delivery slot, lien, capacity parity) are not enforced on the delivery path.
- **Economic result: Not established.** Membership, patronage, capital calls, premiums and write-downs are all priced through the ledger and NAV, but relationship profitability cannot be inferred from one seed or from the scripted reference, and no runtime season was re-probed.

## Finding counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 5 |
| Low | 7 |
| Resolved since prior audit | 1 |

## Documents (one per section-3 co-op stage)

| # | Stage | Document | Result |
|---|---|---|---|
| 1 | Identity, role and reachability — co-op vs competitor | [01-identity-and-reachability.md](01-identity-and-reachability.md) | Fully functional (source-verified) |
| 2 | Best and worst relations and channel assignment | [02-relations-and-channel.md](02-relations-and-channel.md) | Partially functional |
| 3 | Standing as gating credential, and buyer standing | [03-standing-and-buyer.md](03-standing-and-buyer.md) | Partially functional |
| 4 | Capital calls, schedules and capacity | [04-capital-calls-and-capacity.md](04-capital-calls-and-capacity.md) | Partially functional |
| 5 | Task assignment, review and delegation | [05-assignment-and-delegation.md](05-assignment-and-delegation.md) | Partially functional |
| 6 | Payroll analogue: equity, patronage and settlement | [06-equity-patronage-settlement.md](06-equity-patronage-settlement.md) | Partially functional |
| 7 | Safety and compliance analogue: delivery and food-safety gates | [07-safety-and-compliance.md](07-safety-and-compliance.md) | Partially functional |
| 8 | Performance, coaching and autonomy | [08-performance-and-autonomy.md](08-performance-and-autonomy.md) | Partially functional |
| 9 | Specific duties: grain delivery, premium and default | [09-duties-premium-default.md](09-duties-premium-default.md) | Partially functional |
| 10 | Interaction with elevator, buyer and neighbour co-op state | [10-interactions.md](10-interactions.md) | Partially functional |
| 11 | Failure modes | [11-failure-modes.md](11-failure-modes.md) | Partially functional |
| 12 | Economics, invariants and repeatability | [12-economics-invariants-repeatability.md](12-economics-invariants-repeatability.md) | Not verifiable at runtime |
| 13 | Event-driven equity and patronage durability | [13-event-durability.md](13-event-durability.md) | Partially functional |

## Retained seven-gate roll-ups (prior-packet index)

The prior packet used seven gate-named files. They are retained and refreshed to be consistent with the 13-stage audit above; they are roll-ups, not additional stages.

| Gate | Document | Result |
|---|---|---|
| Exposed | [01-exposed.md](01-exposed.md) | Pass |
| Reachable | [02-reachable.md](02-reachable.md) | Pass |
| Executed | [03-executed.md](03-executed.md) | Pass (structure) |
| Effective | [04-effective.md](04-effective.md) | Partial |
| Observable and recoverable | [05-observable-recoverable.md](05-observable-recoverable.md) | Partial |
| Settled and durable | [06-settled-durable.md](06-settled-durable.md) | Source-supported, not re-probed |
| Repeatable and economical | [07-repeatable-economical.md](07-repeatable-economical.md) | Not verifiable at runtime |

Findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md). Method and evidence labels: [verification.md](verification.md).
