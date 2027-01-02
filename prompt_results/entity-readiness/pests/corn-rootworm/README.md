# Corn rootworm (`corn_rootworm`) — FarmBench individual-entity audit

Audit of `prompts/plan-prompt/pest-01-corn-rootworm.md`, re-derived from current source on 2026-12-29. Evidence class for this pass is **source-verified** only; no fixed-seed dispatcher probe or live model run was executed (none was authorized for this run).

## Verdict (post-implementation, 2027-01-02)

**Fully functional** — every finding from the 2026-12-29 audit (F-01..F-06 plus the F-01 documentation drift) is implemented in the engine and covered by a passing regression test. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status) for the per-finding status and [verification.md](verification.md) for the commands that were run.

- Technical support: **implemented and verified** — zoned/whole-field pressure parity, harvest pressure coupling, threshold-vs-realised-loss calibration, the next-day forecast alert and the stage-window disclosure are all live and exercised by tests.
- Economic viability: source arithmetic is now one authority (the advisory break-even is derived from the same `pestQuality` exponent/floor channel that settles the yield); no fixed-seed 365-day dispatcher run was performed, so long-run profitability remains unprobed.

## Audit verdict (2026-12-29, pre-implementation)

**Partially functional** — the `corn_rootworm` profile, the live seeded/persisted pressure -> crop-quality -> yield path, the economic threshold/alert, spray treatment pricing, resistance accrual and beneficial suppression all exist and have live callers. Several real defects remain in the live chain (zoned/whole-field pressure parity, harvest settlement coupling, threshold-vs-realised-loss calibration, and an effectively dead forecast alert), and no runtime probe was run.

- Technical support: **partial (source-verified)**. The core loop is reachable and state-changing; the defects below are Medium/Low, not a dead loop.
- Economic viability: **not runtime-probed**. Source arithmetic shows the advisory threshold and the realised live yield loss disagree (F-03); neither generic reference profitability nor one seed establishes entity profitability.

## Audit context (persona)

| Item | Value |
|---|---|
| Seed | `corn-rootworm-audit-1` (fixed; used for arithmetic only, no probe executed) |
| Ruleset | `standard` |
| Opening scenario | `farm-year-1y` (`buildStartingState`; corn / corn_early on `F-001`) |
| Horizon | 365 days, 4 phases per day |
| Runtime probe | not performed (source-only) |

## Evidence classes

- `source-verified` — established by reading current `src/` and `lat.md/` in this pass.
- `committed-artifact` — none used to establish current status.
- `runtime-probed` — none in this pass.
- `historical` — prior audit report notes only; not used to establish current status.

## Report contents

- [stages.md](stages.md) — stage status overview
- [stage-01-identity-and-profile.md](stage-01-identity-and-profile.md)
- [stage-02-pressure-and-infection.md](stage-02-pressure-and-infection.md)
- [stage-03-advisory-separation.md](stage-03-advisory-separation.md)
- [stage-04-live-settlement.md](stage-04-live-settlement.md)
- [stage-05-threshold-and-treatment.md](stage-05-threshold-and-treatment.md)
- [stage-06-crop-loss-and-quality.md](stage-06-crop-loss-and-quality.md)
- [stage-07-resistance.md](stage-07-resistance.md)
- [stage-08-biological-interactions.md](stage-08-biological-interactions.md)
- [stage-09-observation-and-alerts.md](stage-09-observation-and-alerts.md)
- [stage-10-failure-and-recovery.md](stage-10-failure-and-recovery.md)
- [stage-11-profit-and-repeatability.md](stage-11-profit-and-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Read the design docs (`lat.md/precision-agronomy.md`, `crops.md`, `weather.md`, `compliance-trade.md`, `enterprise-economics.md`, `scoring.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, root `README.md` and `CHANGELOG.md`) and then re-derived every claim from current `src/`.
- Traced `TOOL_REGISTRY` -> `providerVisibleTools`/`exportToolSchemas` -> `availableToolsForState` -> dispatcher validation -> handler -> engine mutation -> Night/tick -> observation -> ledger/NAV -> invariants.
- No source, test, catalog, configuration or `lat.md/` file was modified.

## Implementation pass (2027-01-02)

- All six findings (F-01..F-06) plus the F-01 documentation drift were implemented: see [findings-and-fixes.md](findings-and-fixes.md#implementation-status).
- New regression suite: `tests/unit/entity-readiness/pests-corn-rootworm.test.ts` (13 tests, all passing).
- Commands run and their results are recorded in [verification.md](verification.md).
- Shared-tree blockers observed during verification (not caused by this entity, left untouched): `tests/unit/engine/pests.test.ts` `sclerotiniaHostCropIds` expects `['dry_bean','sunflower']` but the tree now returns `canola` too; `tests/unit/backlog-r8-agent1.test.ts` and the spatial-drift/flowering-heat tests crash in `observe-views.ts#floweringProjectionFor` with `GDD temperatures must be finite and ordered`.
