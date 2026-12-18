# Agent readiness — the irrigation and water-rights farmer (v6, source-only audit)

**Overall verdict: Partially functional.**
**Technical support: Partially functional.** The water mechanics are live end to end (rights → work order → Night settlement → soil water → ET/Ky yield → Energy ledger → NAV), but two "Exposed" gates fail for schema-driven callers and several recovery/observability seams are weak.
**Economics: Not verifiable from source alone.** No fixed-seed 365-day run was performed (operator forbids tests and live-provider probes). Static arithmetic shows rights are expensive and capped well below crop water demand under drought, but it cannot prove a persona profit or loss.

## Evidence metadata (carried in every artifact)

- **seed** = `'farmbench'` — default opening seed, `src/farmbench/engine/scenario.ts#OPENING_SEED` (L313, used at L356/L390). Committed reference-year artifacts use seeds `1`/`2`/`3`, fallback `'3'` (`src/farmbench/runner/scenario-library.ts#V6_PERSONA_COUNTERFACTUAL_SEED`), but none is used as evidence here.
- **rulesetId** = `'realism_v1'` — `src/farmbench/engine/run-config.ts#resolveRunConfig` (L233).
- **opening scenario** — default benchmark opening state built by `src/farmbench/engine/scenario.ts#buildStartingState`; the registered 365-day driver scenario is `farm-year-1y` (`src/farmbench/runner/scenario-library.ts#SCENARIOS` L78–84, `seed: 'scenario-farm-year'`, `days: 365`).
- **horizon** = 365 days / 4 phases per day / 1,460 ticks (root `README.md` L13; `src/farmbench/engine/clock.ts` phase roll).
- **Evidence class**: every material claim below is **source-verified** (static file/symbol reads). No claim is labelled `runtime-probed`. No fixed-seed public-dispatcher probe was run (operator constraint); runtime behavior was not re-probed. Committed artifacts are treated as **historical/committed-artifact** only.

## Audit method and constraints

1. Read the focused design docs first (`lat.md/land-water.md`, `crops.md`, `weather.md`, `crop-operations.md`, `finance.md`, `scoring.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `lat.md/lat.md`, `provenance-integrity.md`) plus root `README.md` and `CHANGELOG.md`; all non-test `lat.md/*.md` were searched for irrigation/water statements. No `plans/` or `deferred/` material was used.
2. Re-derived every status from current source. `lat.md/lat.md` and `lat.md/provenance-integrity.md` were used only as a remediation map / prior-audit lead.
3. No tests, check chains, CI, or live model/provider were invoked. No source, test, catalog, config, or `lat.md/` file was modified.
4. Prior reports (`prompt_results/agent-environmental-readiness-v2/irrigation-winterisation-farmer/`, `.../drought-well-capacity-irrigation-supply-farmer/`) were consulted **only** as historical leads after forming current findings.

## Documents

| File | Stage / purpose |
|---|---|
| [01-orientation.md](01-orientation.md) | Stage 1 — orientation (`get_water_status`, `get_field_status`, `get_weather_forecast`, `get_climate`, `get_upcoming_obligations`) |
| [02-rights.md](02-rights.md) | Stage 2 — rights (`buy_water_right`, `test_well`, `set_field_setbacks`) |
| [03-scheduling.md](03-scheduling.md) | Stage 3 — scheduling (`irrigate_field`, `schedule_irrigation`, `inspect_pivot`) |
| [04-precision-water.md](04-precision-water.md) | Stage 4 — precision water (`set_variable_irrigation`, `schedule_fertigation`) |
| [05-frost-and-winter.md](05-frost-and-winter.md) | Stage 5 — frost and winter (`manage_water_ops`, `winterise_irrigation`, `plant_field`) |
| [06-settlement.md](06-settlement.md) | Stage 6 — settlement (soil, ET/Ky, nutrients, energy ledger, NAV, sale outlets) |
| [07-profit.md](07-profit.md) | Stage 7 — profit and economics (separate from technical support) |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact file/symbol fixes and positive/negative regressions |
| [verification.md](verification.md) | Method, symbol coverage, evidence classes, resolved-since-prior-audit, limitations |

## Finding index (details in `findings-and-fixes.md`)

| ID | Severity | One-line summary | Stage |
|---|---|---|---|
| F27-01 | — (resolved) | Prompt's "still open High" VRI half-water bug no longer reproduces in current source | 4 |
| F27-02 | High | Provider schema under-advertises `rates`, `field_id`, `mm`, `productId`, `rateLbPerAcre` for VRI/fertigation/sensor tools | 3, 4 |
| F27-03 | High | Winterise fee posts before the work order can bind; retry double-charges | 5 |
| F27-04 | Medium | Winterisation overdue alert fires on dryland fields; enabling hint is a dead end | 1, 5 |
| F27-05 | Medium | Burst cannot occur before day 280 even on an unwinterised field in a hard freeze | 5 |
| F27-06 | Medium | `checkIrrigationFeasibility` trusts caller `droughtSeverity` | 2, 3 |
| F27-07 | Medium | `get_water_status` planned-energy advisory is unreachable through validated args | 1 |
| F27-08 | Medium | Idempotency gap in `applyIrrigateCompletion` (no in-function dedup guard) | 3, 6 |
| F27-09 | Low | Water structural invariants omit VRI settlement / frost arms / burst stamps | 6 |
| F27-10 | Low | `frostHarvestGateForField` has no external production caller (doc drift) | 5 |
| F27-11 | Low | Caller-input notice mislabels engine-created effect keys as ignored | 6 |
| F27-12 | Low | Frost-arm eligibility can be steered by caller `forecastMinC`/`targetDay` | 5 |

**Counts:** Critical 0 · High 2 · Medium 5 · Low 4 · Resolved 1.
