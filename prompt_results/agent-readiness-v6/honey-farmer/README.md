# Honey farmer (apiary only) — agentic readiness audit (v6)

## Overall verdict

**Partially functional.** The apiary loop is exposed and reaches real state: establishment, placement, chores, contracts, Evening harvest and `sell_product` all have live handlers and Night callers. Two source-verified id-collision crashes and a withdrawal sale escape break integrity and food-safety parity. No runtime success is claimed.

- **Technical support:** Partial. Core apiary actions mutate persisted state, but colony ids are derived from array length and hive-move notice ids omit a unique component.
- **Economic viability:** Not demonstrated. Committed whole-farm artifacts show a seed-1 loss; no apiary-pure profitable reference exists.

## Scope

`prompts/06-honey-farmer.md` §3 stages 1–6: orientation, establishment, colony management, pollination, harvest and sale/profit for an apiary-only enterprise; crop fields only where a pollination contract or bloom seam requires them.

## Method and evidence labels

Read the prompt in full, all non-test `lat.md/*.md`, root `README.md` and `CHANGELOG.md`, then current `src/`. Prior audits consulted only after current-source analysis, as leads. Labels: **source-verified**, **committed-artifact**, **historical**; nothing runtime-probed. No tests, CLI commands, scripts, runtime probes or live providers were run.

## Severity counts

| Critical | High | Medium | Low |
|---:|---:|---:|---:|
| 2 | 2 | 0 | 0 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Establishment | Partially functional | [stage-2-establishment.md](stage-2-establishment.md) |
| 3 Colony management | Partially functional | [stage-3-colony-management.md](stage-3-colony-management.md) |
| 4 Pollination | Partially functional | [stage-4-pollination.md](stage-4-pollination.md) |
| 5 Harvest | Partially functional | [stage-5-harvest.md](stage-5-harvest.md) |
| 6 Sale and profit | Partially functional | [stage-6-sale-and-profit.md](stage-6-sale-and-profit.md) |

## Top open issues

1. HNY-01 — `establish` reuses a colony id after any colony removal; the next tick throws duplicate colony ids.
2. HNY-02 — same-day hive moves emit duplicate notice ids; the next tick throws duplicate notices.
3. HNY-03 — `trade_with_neighbour` sells honey during withdrawal without the apiary sale gate.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
