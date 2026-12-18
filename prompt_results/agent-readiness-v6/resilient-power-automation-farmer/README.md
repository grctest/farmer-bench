# Agent readiness — the resilient-power and automation farmer (v6, source-only re-audit)

**Overall verdict: Partially functional.**
**Technical support: Partially functional.** The continuity loop is live in source — purchased/infrastructure generators install capacity and fuel, `powerAvailable`/`generatorUsable` gate Night automation, `advancePowerNight` burns and posts fuel on a carried outage, irrigation timers create real `irrigate_run` work orders that settle water, carry-over re-validates paused orders, failed infrastructure blocks/derates the right seams, and NAV prices automation/sensor residuals once. Three gaps keep it short of fully functional: `report_grid_outage` is not expressible through the validated public tool surface, backup power is fail-open without a `generator_auto_transfer` asset, and a $1,000 infrastructure generator grants the same auto-transfer capacity as the $28,000 automation asset.
**Economics: Not verifiable from source alone.** No fixed-seed 365-day dispatcher run was performed (the operator forbids tests and live providers). Static arithmetic can price the capital/fuel/outage legs but cannot establish persona profitability; neither seed 1 nor generic reference profitability is evidence for this persona.

## Evidence metadata (carried in every artifact)

- **seed** = `'farmbench'` — default opening seed, `src/farmbench/engine/scenario.ts#OPENING_SEED` (L313, used at L356/L390). Committed reference-year artifacts use seeds `1`/`2`/`3` with fallback `'3'` (`src/farmbench/runner/scenario-library.ts`), none used as evidence here.
- **rulesetId** = `'realism_v1'` — `src/farmbench/engine/run-config.ts#resolveRunConfig` (L233).
- **opening scenario** — default benchmark opening state from `src/farmbench/engine/scenario.ts#buildStartingState`; the registered 365-day driver is `farm-year-1y` (`src/farmbench/runner/scenario-library.ts`, `days: 365`). Opening cash is `STARTING_CASH_CENTS = 10_000_000` (scenario.ts L82), so the $28,000 generator and $12,000 controller are affordable.
- **horizon** = 365 days / 4 phases per day / 1,460 ticks (root `README.md` L13; `src/farmbench/engine/clock.ts` phase roll).
- **Evidence class**: every material claim below is **source-verified** (static file/symbol reads). No claim is labelled `runtime-probed`. No fixed-seed public-dispatcher probe was run (explicit operator constraint); runtime behavior was not re-probed. Committed artifacts are treated as **historical/committed-artifact** only, and prior reports as **historical** leads.

## Audit method and constraints

1. Read the focused design docs first (`lat.md/land-water.md`, `scheduler.md`, `machinery-labor.md`, `finance.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `lat.md/lat.md`, `provenance-integrity.md`) plus root `README.md` and `CHANGELOG.md`; all non-test `lat.md/*.md` were searched for power/automation statements. No `plans/` or `deferred/` material was used.
2. Re-derived every status from current source before consulting any `agent-readiness*/`, `code-quality*/` or sales/environmental audit. Prior material (`prompt_results/agent-readiness-v6/metered-export-outage-lien-farmer/`) was consulted only as a historical lead after current findings were formed.
3. No tests, check chains, CI, live model/provider, or fixed-seed dispatcher probe were invoked. No source, test, catalog, config, or `lat.md/` file was modified.
4. Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/scoring → invariants. Every named helper was searched for a live production caller.

## Documents

| File | Stage / purpose |
|---|---|
| [01-orientation.md](01-orientation.md) | Stage 1 — `get_power_status`, `get_automation_status`, `get_infrastructure_status`, `get_machinery_status` |
| [02-power.md](02-power.md) | Stage 2 — `buy_automation`, `report_grid_outage`, `refuel_generator` |
| [03-automation-rules.md](03-automation-rules.md) | Stage 3 — `set_automation`, `buy_automation irrigation_controller`, `activate_work_order` |
| [04-carry-over.md](04-carry-over.md) | Stage 4 — `get_work_order_resume`, `set_resume_conditions`, `resume_work_order` |
| [05-capital-and-nav.md](05-capital-and-nav.md) | Stage 5 — `buy_automation`, `buy_sensor`, `get_nav_breakdown` |
| [06-failure-drills.md](06-failure-drills.md) | Stage 6 — `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_bin_safety_status`, housing/irrigation |
| [07-profit.md](07-profit.md) | Stage 7 — profit reconciliation and separation from technical support |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact file/symbol fixes and positive/negative regressions |
| [verification.md](verification.md) | Method, symbol coverage, evidence classes, resolved-since-prior-audit, limitations |

## Finding index (details in `findings-and-fixes.md`)

| ID | Severity | One-line summary | Stage |
|---|---|---|---|
| RPA-01 | High | `report_grid_outage` handler args `days`/`cause`/`extend` are absent from the validated public surface | 2 |
| RPA-02 | Medium | `generatorUsable` fails open without a `generator_auto_transfer` asset (M-39-1 polarity corrected) | 2, 5 |
| RPA-03 | High | A $1,000 infrastructure `generator` grants the same 20 kW auto-transfer backup as the $28,000 automation asset | 2, 5 |
| RPA-04 | Medium | Cancellations never post the advertised priced sunk cost — every caller passes `sunkCostCents: 0` | 4 |
| RPA-05 | Low | `set_automation` provider schema omits `assetId`, so explicit controller binding is undiscoverable | 3 |

**Counts:** Critical 0 · High 2 · Medium 2 · Low 1 · Resolved 3.
