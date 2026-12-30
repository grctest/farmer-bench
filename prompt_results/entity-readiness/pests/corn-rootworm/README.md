# Corn rootworm (`corn_rootworm`) — FarmBench individual-entity audit

Audit of `prompts/plan-prompt/pest-01-corn-rootworm.md`, re-derived from current source on 2026-12-29. Evidence class for this pass is **source-verified** only; no fixed-seed dispatcher probe or live model run was executed (none was authorized for this run).

## Verdict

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
