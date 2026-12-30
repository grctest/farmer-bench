# Prompt: The neighbour farmer (FarmBench individual-entity audit)

Static, source-first audit for `prompts/plan-prompt/workers-11-neighbour-farmer.md` (stakeholder `neighbour-hansen`, neighbour farm `npc-hansen`). Re-derived from the current tree on 2026-12-30.

## Verdict

**Partially functional**

- Technical support: **partially supported**. Catalog identity, neighbour standing/bands, standing-adjusted trade prices, drift-risk hold, drift complaints, complaint repair, reputation mirroring and NAV pricing are all wired with live callers. Five advertised capabilities are a
  dead, misleading or missing seam: no pre-spray neighbour notification, lend/borrow moves no machine capacity (and borrow delivers no machine), the neighbour is not a classified counterparty, no standing precondition/refusal exists on `trade_with_neighbour`, and farm donations are refused. The shared elevator competition with `npc-hansen` is a frozen constant, not a contested queue.
- Economic result: **not established**. No fixed-seed 365-day run was executed (no operator authorization for a public-dispatcher probe). Source arithmetic establishes defects (unlimited neighbour input supply, bypass of elevator slots) but cannot establish entity profitability or terminal-state reachability.

## Probe parameters

- Seed / horizon / ruleset / opening scenario: standard ruleset, `standard` opening scenario, 365-day / 4-phase horizon (1,460 ticks), fixed-seed harness not re-run.
- Evidence classes used: `source-verified` (primary), `committed-artifact` (lat.md current-state text only), `historical` (prompt's post-remediation note). **No `runtime-probed` claims.**

## Method

- Read `lat.md/community-welfare.md`, `enterprise-economics.md#Options and negotiation`, `marketing-channels.md#Elevator and freight`, `events-markets.md`, `finance.md`, `crop-operations.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, plus root `README.md`/`CHANGELOG.md`.
- Traced `TOOL_REGISTRY` → `providerVisibleTools` → `availableToolsForState` → `invokeTool` handler → engine mutation → Night/tick → observation → ledger/scoring → invariants for every community tool.
- Verified 17 prompt anchors and 11 `lat.md` references resolve in the current tree (see [verification.md](verification.md)).

## Section-3 stage coverage

| # | Stage | Primary document |
|---|---|---|
| 1 | Identity, role and reachability | [01-exposed.md](01-exposed.md) |
| 2 | Best and worst relations and assignment of trades | [01-exposed.md](01-exposed.md), [04-effective.md](04-effective.md) |
| 3 | Standing as gating credential, reputation | [03-executed.md](03-executed.md) |
| 4 | Shared capacity, elevator slots, capacity fatigue | [03-executed.md](03-executed.md), [04-effective.md](04-effective.md) |
| 5 | Task assignment, review, delegation of trades | [03-executed.md](03-executed.md) |
| 6 | Payroll analogue: prices, terms, settlement | [06-settled-durable.md](06-settled-durable.md) |
| 7 | Safety, complaints and health of the relationship | [07-repeatable-economical.md](07-repeatable-economical.md) |
| 8 | Performance, coaching and autonomy | [05-observable-recoverable.md](05-observable-recoverable.md) |
| 9 | Specific duties: trade, lend/borrow, donation | [04-effective.md](04-effective.md) |
| 10 | Interaction with elevator, buyer, co-op | [04-effective.md](04-effective.md) |
| 11 | Failure modes | [05-observable-recoverable.md](05-observable-recoverable.md) |
| 12 | Economics, invariants, repeatability | [06-settled-durable.md](06-settled-durable.md), [07-repeatable-economical.md](07-repeatable-economical.md) |
| 13 | Event-driven durability of the relationship | [06-settled-durable.md](06-settled-durable.md) |

## Findings summary

| ID | Severity | Finding | Status |
|---|---|---|---|
| NF-01 | High | No neighbour-notification step before spraying | open |
| NF-02 | High | Lend/borrow moves no machine capacity; borrow delivers no machine | open |
| NF-03 | High | `neighbour-hansen` is not a classified counterparty; `get_reputation` detail reports a donation class | open |
| NF-04 | High | No standing precondition or refusal on `trade_with_neighbour` | open |
| NF-05 | Medium | Farm donations are refused (neighbour is ineligible) | open |
| NF-06 | Medium | Water setback is advisory only (water-body neighbour, not Hansen) | open |
| NF-07 | High | `trade_with_neighbour` buy is an unlimited, uncapped input market bypass | new |
| NF-08 | Medium | Neighbour sales bypass shared elevator slots and delivery booking | new |
| NF-09 | Medium | Shared elevator competition with `npc-hansen` is a frozen constant | new |
| NF-10 | Medium | Overdue equipment loans have no consequence and no alert | new |
| NF-11 | Low | `get_community` omits `acres`, `cropId`, `lastInteractionDay` | new |
| NF-12 | Low | Provider schema drift on `get_reputation`, `respond_to_complaint` | new |
| NF-13 | Low | `npc-hansen` rows share display name with `neighbour-hansen`; crew/machines are metadata | new |
| NF-14 | Low | Farm drift exposure requires the neighbour's crop to match the sprayed crop | new |
| NF-15 | Low | `file_complaint` has no evidence/cost gate and complaints do not escalate | new |

Details, fixes and regression scenarios are in [findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [01-exposed.md](01-exposed.md)
- [02-reachable.md](02-reachable.md)
- [03-executed.md](03-executed.md)
- [04-effective.md](04-effective.md)
- [05-observable-recoverable.md](05-observable-recoverable.md)
- [06-settled-durable.md](06-settled-durable.md)
- [07-repeatable-economical.md](07-repeatable-economical.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

