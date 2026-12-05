# Harvest-logistics farmer — FarmBench agent-readiness v6 audit

## Verdict

- **Overall: Partially functional**
- **Technical support: Partially functional** — the contractor market (capacity, overlap, deferral, cancellation/expiry, Night settlement, reputation) is live and source-verified; the grain-cart and straw seams are records only. Cart starvation is alert-only with caller-authored cart capacity, and straw fate is persisted but never consumed by residue, nutrient, or settlement code.
- **Economic viability: Not verifiable** — no fixed-seed harvest-logistics persona season was run; the published scripted reference is unprofitable on seeds 1–3 and does not represent this persona.

Runtime behavior was **NOT re-probed**. Claims are **source-verified**, **committed-artifact**, or **historical**.

## Recorded run parameters (no run executed)

| Parameter | Value |
|---|---|
| Seed | none executed (no probe authorized) |
| Ruleset | single mode `realism_v1` (the only shipped ruleset) |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`) |
| Horizon | 365 days / one crop year |
| Persona | harvest-operations coordinator: assign grain carts, book non-overlapping custom crews, set straw fate, pay fuel and wear honestly; no combine tuning, drying, marketing, or selling services to neighbours |

## Index

| Stage | Document | Gate verdict (source) |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Functional in source |
| 2 Grain carts | [02-grain-carts.md](02-grain-carts.md) | **Partial** — advisory records, starvation alert-only (V33-01, High) |
| 3 Custom crews | [03-custom-crews.md](03-custom-crews.md) | Partial — contractor market live; `manage_harvest crew` charged with no cancel/expiry (V33-05) and no shared overlap calendar (V33-06) |
| 4 Standing effects | [04-standing-effects.md](04-standing-effects.md) | Functional for `hire_contractor`; absent for `manage_harvest crew` |
| 5 Straw fate | [05-straw-fate.md](05-straw-fate.md) | **Partial** — reachable but unconsumed (V33-03, High) |
| 6 Cost settlement | [06-cost-settlement.md](06-cost-settlement.md) | Functional in source (no duplicate crew/fuel/wear charge found) |
| 7 Profit | [07-profit.md](07-profit.md) | Not verifiable |

- [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

Shared plumbing traced: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants.
