# Chicken farmer (layers / broilers) - agent-readiness audit

Prompt: `prompts/scenario-prompts/01-chicken-farmer.md`
Audited: FarmBench source tree at `/workspace/farmer-bench` (realism_v1, sole ruleset).
Mode: **source-only audit**. No tests, no full check chain, no live model provider, and no dispatcher probe were run (operator constraint; probe not authorized). Therefore **no claim below is runtime-probed**.

**Overall verdict: Partially functional**

- **Technical support:** the poultry core is exposed, reachable and executed from the public surface: `manage_poultry`, `buy_livestock`, `manage_livestock`, `process_livestock`, `sell_product`, `send_to_processing`, the species chores and `manage_predation` each have exactly one provider-visible registration; the hatchery and layer-program Night passes have a live caller in `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (lines 537-538) inside `#createLaborSystem`. The loop runs, but several advertised sub-mechanics are ineffective or actively harmful (registered-layer production is capped at the unregistered baseline, forced molt never resets the lay curve, restocked head never joins the flock programme, and the on-farm processing outlet values meat at live weight while the processor outlet dresses it).
- **Economic result:** **not established**. There is no fixed-seed poultry-only margin, and no runtime probe was run. Source-derived arithmetic (clearly labelled, with assumptions) suggests an unregistered layer flock is strongly cash-positive and that registering it reduces per-bird egg revenue; the only committed reference artifact is a mixed-enterprise scripted year that is unprofitable on its published seeds. Neither proves persona profitability.

## Persona record

| Item | Value |
|---|---|
| Seed | `chicken-farmer-audit-2026` (fixed for any hypothetical run; **no run executed**) |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | `standard` opening from `src/farmbench/engine/scenario.ts#buildStartingState`: herd `H-001` (60 layers, day 126), 10,000,000c cash, 2,000 kg layer ration, 1,000 kg straw bedding; **no** `poultryCycle` registered |
| Horizon | 365 days / 1,460 ticks (4 phases/day) |
| Persona | Layer and/or broiler enterprise only; buys feed/bedding, runs hatchery/layer program, sells eggs, spent hens or meat chickens |

## Stages

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 | Acquisition | [stage-2-acquisition.md](stage-2-acquisition.md) | Fully functional |
| 3 | Setup (hatchery / layer program) | [stage-3-setup.md](stage-3-setup.md) | Partially functional |
| 4 | Daily care | [stage-4-daily-care.md](stage-4-daily-care.md) | Partially functional |
| 5 | Health and breeding | [stage-5-health-breeding.md](stage-5-health-breeding.md) | Partially functional |
| 6 | Production | [stage-6-production.md](stage-6-production.md) | Partially functional |
| 7 | Harvest and sale | [stage-7-harvest-sale.md](stage-7-harvest-sale.md) | Partially functional |
| 8 | Profit | [stage-8-profit.md](stage-8-profit.md) | Not verifiable |

Supporting documents:

- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings, exact fixes, positive/negative regression scenarios.
- [verification.md](verification.md) - method, evidence inventory, symbol verification table, coverage gaps.

## Evidence labels

- **source-verified** - read directly in current `src/farmbench` source during this session.
- **committed-artifact** - a checked-in artifact or lat.md statement: dated evidence, not proof that today's source behaves identically.
- **runtime-probed** - **none** in this audit.
- **historical** - prior audit notes, used only as leads after current-source analysis.

## Scope guardrails applied

The owner's home life and succession planning were not audited. Cow/honey/orchard/greenhouse/machinery tech trees were read only where a poultry action depends on them (feed purchase, housing, predator control, death disposal, ledger). Owner fatigue appears only as an operational capacity note. `plans/` and `deferred/` were not read.
