# Prompt: The aquaculture / fish-pond farmer

Audit of `prompts/scenario-prompts/14-aquaculture-fish-pond-farmer.md`, re-derived source-first from the current tree on **2026-12-28**.

## Overall verdict

**Fully functional (post-implementation, 2026-12-30)**

- **Technical support: Fully functional.** All 13 findings in this report (F14-04, F14-07, F14-08, F14-09, F14-10, F14-11, F14-12, F14-13, F14-14, F14-15, F14-16, F14-17, F14-18) are implemented and verified by targeted regression tests in `tests/unit/v6-aquaculture-implementation.test.ts` plus the refreshed `tests/unit/entity-readiness/animals-fish-pond.test.ts` and `tests/unit/engine/crop-animal-expansion.test.ts`. No finding remains blocked, deferred, or partially implemented.
- **Economic result: viable for a carefully managed 40-acre pond cycle.** Nightly structure wear is re-rated to `POND_BASE_WEAR_PER_NIGHT = 0.02` condition points (stress-scaled) while repair stays NAV-neutral, so a managed grow-out clears a positive NAV margin; the cold start still requires owned land plus pond capital (fleet liquidation or borrowing remains the opening financing path).
- **Original audit context (2026-12-28):** the pre-fix audit returned "Partially functional" for both technical support and economics; the stage evidence below is preserved as originally recorded.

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
