# Agent readiness review — FarmBench

This folder audits whether an AI agent can actually run a profitable 365-day season **through the public tool surface**, comparing the intent in the project's `lat.md/` knowledge graph and `README.md` against the shipped code.

Scope: agentic farming operations — world/rulesets, phase clock, work orders, the public tool surface, and the full operational loop (acquire → hire/delegate → plant/tend/care → harvest/store/sell → profit). **Out of scope:** the farmer's home life and post-death succession planning.

## Method

1. Read every non-test `lat.md/*.md` doc plus the root `README.md` (test specs under `lat.md/tests/`, `plans/`, and `deferred/` were excluded).
2. Adopted the perspective of an agent with 365 days, 4 phases/day and tight per-phase round budgets, working only through tool calls.
3. Verified reality by executing the dispatcher directly (fresh `createRun` + `createSession` + `invokeTool` probes) and reading the corresponding source, including the known-working `scripted_farm_year` driver.

Every claim below cites a `lat.md/` doc and/or a `src/...:line` source location. Citations to `lat.md/` use the form `lat.md/<file>#<Section>`.

## Bottom line

The core loop is **wired and executable**: a 40-acre field plus a 60-head layer flock can be planted, tended, harvested, stored/sold, and financed through the dispatcher for a full year, and inputs/equipment/labor/livestock purchases all mutate real state. The `scripted_farm_year` driver demonstrates this (`lat.md/runner-scripts.md`, `src/farmbench/runner/scripted.ts:188-639`).

It is **not agent-ready as a reliable profitable benchmark**, for five reasons:

| # | Finding | Severity | Status |
|---|---|---|---|
| F1 | A common animal-health action (`manage_livestock` `pregnancy_check`, and fee-charging `call_vet`/`assist_birth`) leaves `finance.cashCents` stale vs the ledger; the next `end_phase` throws an uncaught invariant error and the run dies. Reproduced. | **Critical** | **Fixed** + 3 regression tests |
| F2 | The published scripted reference is profitable on **1 of 3** fixed seeds (+$44.5k / −$56.0k / −$56.5k); crop quality/yield are explicitly "partial and uncalibrated." Profitability is a weather lottery, not a learnable strategy. | **High** | **Root cause removed** (repair-driven NAV mint; harvest yield fixed). Reference is now honestly 0/3 profitable; full cost/yield calibration needs external data. |
| F3 | The agent's text prompt is an argument-name-only cheat sheet; the crucial semantics (activation binding, frost override, planting windows, reflection exit) live only in native schemas that most providers never see, or not at all. Reads also consume the scarce round budget. | **High** | **Fixed** (rules added to prompt, tool args expanded, transcript bounded) |
| F4 | Work orders stall on machine breakdown and **require** manual repair + `activate_work_order`; no auto-resume exists. An agent that misses this loses the crop (order auto-cancels at 21 days). | **High (design, but agent-hostile)** | **Mitigated** (observation now emits an actionable recovery alert) |
| F5 | Dead/misleading surface: placeholder gating is vestigial, `renderToolSignatures` is dead code, the tool README names the wrong files, `get_pesticide_storage` has a schema but no tool, and disaster grants advertise a lever that pays $0. | **Medium** | **Fixed** |

See [implementation-status.md](implementation-status.md) for the exact changes, tests, and the remaining F2 diagnosis.

There are **no missing enabling tools** and **no live `NOT_IMPLEMENTED` handlers** — the registry has 359 unique, wired tools. The problems are in correctness, discoverability, calibration, and control-flow traps, not in absent wiring.

## Document map

| Document | Covers |
|---|---|
| [world-model.md](world-model.md) | Intended world, `standard` vs `realism_v1`, phase clock, work orders, tool surface — intent vs code |
| [stage-1-orientation.md](stage-1-orientation.md) | Stage 1: sensing the farm, market, capacity, obligations, profit levers |
| [stage-2-acquisition.md](stage-2-acquisition.md) | Stage 2: seeds/inputs, equipment, land, hiring |
| [stage-3-work-orders-and-labor.md](stage-3-work-orders-and-labor.md) | Stage 3: work orders, activation, scheduling/breakdown, delegation |
| [stage-4-crops-and-harvest.md](stage-4-crops-and-harvest.md) | Stage 4: planting windows, frost, tending, harvest, drying |
| [stage-5-animals.md](stage-5-animals.md) | Stage 5: buying, feeding/watering/collecting, health, selling — includes F1 |
| [stage-6-storage-and-sales.md](stage-6-storage-and-sales.md) | Stage 6: storage, haul/elevator/direct/livestock sale paths, scoring |
| [stage-7-agent-loop-and-profit.md](stage-7-agent-loop-and-profit.md) | Provider loop, phase/reflection control flow, observability, profitability (F2/F3) |
| [findings-and-fixes.md](findings-and-fixes.md) | Consolidated prioritized findings with concrete fixes |

Per-persona audits live in 26 sibling folders (`adaptive-strategy-switching-farmer` … `value-added-direct-marketing-farmer`). They record the original audit findings; [implementation-status.md](implementation-status.md) is the live status. Tier 0 (run-killers and money faucets), Wave A (owner-only night passes, provider schemas, value-added loop, observation), Wave B (premiums reaching cash, state-derived capacity, missing producers) and Wave C (hidden-truth leaks, co-op/crew/regenerative dead seams) are implemented with regression tests. What remains is economic calibration of fixed costs and yields plus a profitability floor — both need external agronomic/economic data, not a local constant change.

## Severity legend

- **Critical** — crashes a run or makes a documented core action unusable.
- **High** — blocks or misleads a competent agent trying to farm profitably.
- **Medium** — dead code, stale docs, or a suboptimal but survivable path.
- **Design** — intentional mechanic that nonetheless requires specific agent handling.
