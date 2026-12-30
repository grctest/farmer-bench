# White mould (`white_mould`) — FarmBench individual-entity audit

Audit of `prompts/plan-prompt/pest-04-white-mould.md`, re-derived from current source on 2026-12-29. Evidence class for this pass is **source-verified** only; no fixed-seed dispatcher probe or live model run was executed (none was authorized for this run).

## Verdict

**Partially functional** — the `white_mould` profile, the live seeded/persisted pressure → persisted infection pressure → harvest grade/value settlement path, the 2,800¢/acre treatment charge, the economic threshold, resistance accrual and the observation seams all exist and have live callers. Two High defects sit in the observation/treatment gate (a free `scout_field` walk records a weed profile on soybean and blocks the fungicide gate; the threshold alert derives an all-guilds-equal pressure and misnames the crop's aphid as the alerted pest). Several Medium defects remain in the live chain (no soybean spray window, efficacy mismatch, sticky infection pressure, threshold observation gap).

- Technical support: **partial (source-verified)**. The core disease loop is reachable and state-changing; the High/Medium defects below block or mislead the operational path.
- Economic viability: **not runtime-probed**. Static arithmetic shows the published 0.55 treatment efficacy does not match the live 0.3 infection-pressure multiplier (F-04). Neither generic reference profitability nor one seed establishes entity profitability.

## Audit context (persona)

| Item | Value |
|---|---|
| Seed | `scenario-crops-only` (fixed; used for arithmetic only, no dispatcher probe executed) |
| Ruleset | `realism_v1` (default `run-config` ruleset) |
| Opening scenario | `crops-only-year` (`SCENARIOS`, `crops_only` driver; corn / soybean calendar) |
| Horizon | 365 days, 4 phases per day (`M/A/E/N`, interactive `M/A/E`, Night automation) |
| Host crop | `soybean` (soybean stand, 70 bu/ac yield ceiling, 1,150¢/bu spot reference → 80,500¢/acre crop value) |
| Runtime probe | not performed (source-only) |

## Evidence classes

- `source-verified` — established by reading current `src/` and `lat.md/` in this pass.
- `committed-artifact` — none used to establish current status.
- `runtime-probed` — none in this pass.
- `historical` — prior audit report notes only; not used to establish current status.

## Report contents

- [stages.md](stages.md) — stage status overview
- [stage-01-identity-and-profile.md](stage-01-identity-and-profile.md)
- [stage-02-pressure-and-infection-model.md](stage-02-pressure-and-infection-model.md)
- [stage-03-advisory-only-separation.md](stage-03-advisory-only-separation.md)
- [stage-04-live-settlement-path.md](stage-04-live-settlement-path.md)
- [stage-05-economic-threshold-and-treatment.md](stage-05-economic-threshold-and-treatment.md)
- [stage-06-crop-loss-and-quality.md](stage-06-crop-loss-and-quality.md)
- [stage-07-resistance-across-seasons.md](stage-07-resistance-across-seasons.md)
- [stage-08-beneficial-and-wildlife-interaction.md](stage-08-beneficial-and-wildlife-interaction.md)
- [stage-09-observation-and-alerts.md](stage-09-observation-and-alerts.md)
- [stage-10-failure-modes-and-recovery.md](stage-10-failure-modes-and-recovery.md)
- [stage-11-profit-and-repeatability.md](stage-11-profit-and-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Read the design docs (`lat.md/precision-agronomy.md`, `crops.md`, `weather.md`, `compliance-trade.md`, `enterprise-economics.md`, `scoring.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`), root `README.md` and `CHANGELOG.md`.
- Re-derived every claim from current `src/`: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → Night/tick → observation → ledger/NAV → invariants.
- Two direct pure-function evaluations (`pestPressureComponents`/`profileForCropState`, and `scout_field`/`scout_field_visit` handlers plus `sprayThresholdBlock`) were used only to confirm source-derived arithmetic on the fixed seed; these were not dispatcher/attempt runs and are not reported as runtime-probed.
- No source, test, catalog, configuration or `lat.md/` file was modified.
