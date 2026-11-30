# Verification — paid-information-portfolio farmer

## Method

Source-only re-derivation from direct reads of `src/` and `lat.md/` at HEAD `b170eff` (2026-11-28). Design docs: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, plus `information-programs.md#Sensors and subscriptions`/`#Information dating`, `precision-agronomy.md#Strip trials`, `events-markets.md#Markets and prices`. No `plans/`, `deferred/`, tests or `.cache` as authority.

## Evidence classes applied

| Class | Used for |
|---|---|
| source-verified | All stage traces, F110-01 and checked non-findings. |
| committed-artifact | `lat.md` closure notes. |
| runtime-probed | **None** — no authorized dispatcher probe. |
| historical | Earlier audit folders, leads only. |

## Recorded persona parameters

Seed `7`, ruleset `standard`, opening `default crop farm with cash for information purchases`, horizon `365 days (yearIndex 0)`. No `bun test`, full check chain, live model or fixed-seed season run.

## Source-level checks establishing F110-01

- Fidelity is computed in `info-sensors.ts:161`, `info-subscriptions.ts:151`, `info-network.ts:398` and consumed by observation/advice (`observe.ts:2802-2808`, `quote.ts:71`).
- `get_marketing_plan` (`info-economy.ts:1009`) returns only a plan + coherence evaluation; `submit_forecast` (`:1034-1039`) states forecasts never change farm physics; `get_forecast_calibration`/`get_trial_results` are readouts.
- No public handler reads a fidelity multiplier to mutate a priced sale/input decision.

## Renewal verification

Renewed 2026-11-30 by direct source reads only. No runtime provider, fixed-seed dispatcher probe, `bun test`, or full suite was run. Exact reads used: symbol-name greps across `src/farmbench/**/*.ts` for `record_marketing_plan` (coherence-only), `submit_forecast`, `publishedSensorNoiseMultiplier`, `settleStripTrialsNight`; targeted file reads of the handler/engine sites named in [findings-and-fixes.md](findings-and-fixes.md); registry provider-visibility via `src/farmbench/tools/registry.ts#TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`; read `lat.md/remediation-state.md`, root `README.md` and `CHANGELOG.md` as committed-artifact context. All renewed status claims are source-verified; runtime behavior is not re-probed.
