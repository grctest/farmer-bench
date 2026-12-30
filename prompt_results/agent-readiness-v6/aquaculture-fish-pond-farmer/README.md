# Prompt: The aquaculture / fish-pond farmer

Audit of `prompts/scenario-prompts/14-aquaculture-fish-pond-farmer.md`, re-derived source-first from the current tree on **2026-12-28**.

## Overall verdict

**Partially functional**

- **Technical support: Partially functional.** All seven pond tools (plus the read-only night preview) are uniquely registered, provider-visible and exported, and the build → stock → care → night growth → harvest → sell path exists end-to-end in source. One High structural defect lets the scheduler consume a fish harvest work order without producing a fish lot; several Medium gaps affect repair pricing, discoverability, `lotId` targeting, and rejection recovery.
- **Economic result: not established and, by source-derived arithmetic, not viable as a standalone cold-start enterprise.** The cycle clears its fingerling-and-feed charge (gross), but the nights' pond-structure wear writes down the full pond capital within roughly 50 stocked nights and repair costs the full capital per cycle; the standard opening also has no owned field and $100,000 of cash against a ≥ $140,000 pond plus land.

## Header (seed, ruleset, scenario, horizon)

- **Seed:** no dispatcher probe was executed (operator authorization for a fixed-seed probe was not available). The intended probe seed is `--seed 1`. All runtime claims are **not re-probed**; source-derived arithmetic is labelled accordingly.
- **Ruleset:** `realism_v1` — `createSession` passes `'realism_v1'` to `catalogSystemOptions`.
- **Opening scenario:** default `buildStartingState(catalog)`: day 1, year 0, morning; 40-acre leased parcel `home_place_40` (field `F-001`); cash `10,000,000` cents; 10-machine starting fleet (`17,800,000` cents resale); one 60-head layer herd; no hired labour; no water rights; no `extendedSystems.aquaculture` seam.
- **Horizon:** 365 days / 1,460 ticks (four phases per day; `DAYS_PER_CROP_YEAR = 365`).
- **Evidence classes:** `source-verified` (current source reads), `source-derived arithmetic` (catalog/constant calculation, not proof of execution), `historical` (prior findings only). No `runtime-probed` claims are made.

## Gate summary (five-step view)

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical |
|---|---|---|---|---|---|---|---|
| 1 Orientation | yes | yes | n/a | partial | partial | n/a | partial |
| 2 Build | yes | no from cold start (leased field; needs `buy_land`) | yes | yes | partial | yes | no (capital) |
| 3 Stock / care | yes | yes | yes | yes | partial | yes | partial |
| 4 Growth window | yes | yes | yes | yes | yes | yes | partial |
| 5 Harvest | yes | yes | yes | high defect | partial | yes | no |
| 6 Sale | yes | yes | yes | partial (`lotId`) | partial | yes | partial |
| 7 Profit / repeat | n/a | partial | n/a | no | partial | partial | no |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-build.md](stage-2-build.md)
- [stage-3-stocking-and-care.md](stage-3-stocking-and-care.md)
- [stage-4-growth-window.md](stage-4-growth-window.md)
- [stage-5-harvest.md](stage-5-harvest.md)
- [stage-6-sale.md](stage-6-sale.md)
- [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md)

## Method

- Read the required `lat.md/` docs first, then traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handlers → engine mutations → scheduler/Night → observation → ledger/scoring → invariants.
- Ran read-only module-level introspection of the registry (no dispatcher session, no fixed-seed probe, no model provider, no `bun test`).
- Prior report contents were replaced; nothing in `prior/` or `probes/` was touched (neither exists in this folder).
- No source, test, catalog, config or `lat.md/` file was modified.
