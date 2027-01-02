# Prompt: The neighbour farmer (FarmBench individual-entity audit)

Static, source-first audit for `prompts/plan-prompt/workers-11-neighbour-farmer.md` (stakeholder `neighbour-hansen`, neighbour farm `npc-hansen`). Re-derived from the current tree on 2026-12-30.

## Verdict

**Implemented and verified** (re-audited 2027-01-02 against the current working tree).

- Technical support: **supported**. Every finding NF-01..NF-15 is implemented and covered by a regression test in `tests/unit/entity-readiness/workers-neighbour-farmer-impl.test.ts` (22 tests, all passing): pre-spray `notify_neighbour` notices, real lend/borrow machine capacity, a classified `neighbour_farm` counterparty, hostile refusal / strained cap on `trade_with_neighbour`, bounded farm product gifts, hard 30 m water setback, capped neighbour input buys posting by category, bounded local neighbour sales, a calendar-varying shared elevator queue, overdue-loan Night sweep and alerts, complete `get_community` identity rows, narrowed provider schema, disambiguated Hansen display names, any-crop drift exposure and an evidence/cost/escalation gate on `file_complaint`.
- Economic result: **not established by a fixed-seed 365-day run** (this pass did not run one). The source-level defects that made the relationship free or unbounded (unlimited neighbour input supply, elevator-slot bypass, free complaint filing, cosmetic lend/borrow) are closed, so the relationship is now priced and bounded. Terminal-state reachability over 365 days remains unmeasured.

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
| NF-01 | High | No neighbour-notification step before spraying | implemented |
| NF-02 | High | Lend/borrow moves no machine capacity; borrow delivers no machine | implemented |
| NF-03 | High | `neighbour-hansen` is not a classified counterparty; `get_reputation` detail reports a donation class | implemented |
| NF-04 | High | No standing precondition or refusal on `trade_with_neighbour` | implemented |
| NF-05 | Medium | Farm donations are refused (neighbour is ineligible) | implemented |
| NF-06 | Medium | Water setback is advisory only (water-body neighbour, not Hansen) | implemented |
| NF-07 | High | `trade_with_neighbour` buy is an unlimited, uncapped input market bypass | implemented |
| NF-08 | Medium | Neighbour sales bypass shared elevator slots and delivery booking | implemented |
| NF-09 | Medium | Shared elevator competition with `npc-hansen` is a frozen constant | implemented |
| NF-10 | Medium | Overdue equipment loans have no consequence and no alert | implemented |
| NF-11 | Low | `get_community` omits `acres`, `cropId`, `lastInteractionDay` | implemented |
| NF-12 | Low | Provider schema drift on `get_reputation`, `respond_to_complaint` | implemented |
| NF-13 | Low | `npc-hansen` rows share display name with `neighbour-hansen`; crew/machines are metadata | implemented |
| NF-14 | Low | Farm drift exposure requires the neighbour's crop to match the sprayed crop | implemented |
| NF-15 | Low | `file_complaint` has no evidence/cost gate and complaints do not escalate | implemented |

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

