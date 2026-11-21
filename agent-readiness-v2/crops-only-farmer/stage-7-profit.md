# Stage 7 — Profit (fixed-seed 365-day results)

A strictly crops-only season is **still not profitable at any tested fixed seed**. The many correctness fixes (settlement-to-cash, grade table, yield from potential×quality, machinery NAV exploit removal) did not close the gap: the crops-only driver still destroys ~$36k more value than the zero-action no-op driver. This remains the headline blocker for agentic readiness.

## Intended behaviour (design)

- A competent 365-day crop rotation should be able to turn a positive margin after seed, fertilizer, fuel, drying, freight, and insurance/FSA costs; NAV is the single scoring basis (`lat.md/scoring#NAV and outcomes`, `src/farmbench/engine/scoring.ts#scoreFarmRun`).
- The published scripted-year baseline is reproducibility evidence, **not** a profitability claim; `scripts/check-reference-year.ts` verifies committed NAVs and lot counts but enforces no profitability floor because the economics do not clear one (`lat.md/validity-evidence#Baselines`, root `README.md:3-7`).

## Measured results (current code, seed 1, 365 days = 1460 ticks)

Probes via `runLifecycleDriver(driver,'1',365)` using `/workspace/.tools/bun`:

| Driver | Seed | Opening NAV | Terminal NAV | Profit | Profitable? |
|---|---|---|---|---|---|
| `crops_only` | 1 | 27,438,000¢ | 18,396,122¢ | **−9,041,878¢ (−$90,418.78)** | No |
| `scripted_farm_year` | 1 | 27,486,000¢ | 21,936,166¢ | −5,549,834¢ (−$55,498.34) | No |
| `noop_loop` | 1 | 27,486,000¢ | 22,067,345¢ | −5,418,655¢ (−$54,186.55) | No |

Committed reference baseline for seeds 1-3 (all `profitable:false`): −$55,498.34 / −$50,071.20 / −$48,581.64, with `harvestedCropLots: 1` each (`docs/reference/scripted-year-baseline.json:18-44`). This matches `agent-readiness/implementation-status.md` (machinery NAV fix regenerated the baseline to 0/3 profitable).

`crops_only` seed 1 recorded 1,700 successful tool calls and 0 rejected; the loss is not an error cascade. All three drivers returned `outcome:"completed"` at exactly 1460 ticks.

## Interpretation

- The no-op run loses ~$54.2k/year from fixed obligations alone: household draw (~$36k/yr, `src/farmbench/engine/scenario.ts`), cash rent for 40 acres (`src/farmbench/catalog/data/parcels.json`), insurance/upkeep/interest (`lat.md/finance#Obligations, tax, and bankruptcy`). This is the hole any crop margin must first fill.
- `crops_only` splits the field and rotates `corn_early → soybean → oats` (`src/farmbench/runner/lifecycle-drivers.ts#cropsOnlyOpeningState`), buying seed each year. With one 40-acre field, a ~$30k gross margin cannot cover ~$54k of fixed costs, and the driver's extra input spend deepens the loss.
- The v1 value-destruction findings F-04/F-08/F-09 are now FIXED, yet the measured crops-only loss is unchanged (−$90,418.78). The residual gap is **calibration**, not the old bugs: crop factors are "intentionally partial and uncalibrated" (`README.md:7`), and `lat.md/validity-evidence#Baselines` explicitly notes realized yields and fixed costs need external calibration before a profitability floor can be enforced.
- **N-01** compounds this: the scripted driver's grain sale is still rejected (`rejectedCropLots:1`), so even the modest crop revenue the driver could realize is not booked.
- Under `realism_v1` the catalog wires extra `supplyShocks` physics (`src/farmbench/engine/systems.ts:82-86`), so profitability cannot be compared across rulesets on one leaderboard (`lat.md/architecture#Rulesets and comparability`).

## What works now

- The phase clock and drivers advance exactly 365×4 = 1460 ticks; `end_phase`/`end_day` are reachable in all phases (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`).
- `get_profit_levers` and `get_observation().opportunities` publish prerequisite tool names (probe: `crop` → `plant_field`, `storage` → `store_root_crop`, `precision` → `order_imagery`, etc.) (`src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`, `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities`).

## What is broken or missing now

- **F-03 (Critical, still-open): no profitable crops-only path** at seed 1 (and all reference seeds). An agent optimizing perfectly cannot reach a positive margin with the current 40-acre opening and fixed obligations.
- **N-01 (High, still-open):** scripted grain sale not dried/hauled → crop revenue not realized (stage 5/6).
- **F-01 (Critical, still-open):** any agent that irrigates crashes before it can finish the season (stage 3).
- **F-14 / F-15 (Medium, still-open):** explicit `standard` flags still record non-herd livestock detail and `realism_v1` adds `supplyShocks`; these break the "standard hashes unchanged" / cross-ruleset comparability guarantees (`src/farmbench/engine/run-config.ts#resolveLivestockDetail:111-126`, `src/farmbench/engine/systems.ts:82-86`). Out of scope as livestock features, but relevant to a crop agent that passes rule flags.

## Exact fixes

1. Fix F-01 and N-01 first so a full crop year is survivable and grain revenue actually settles (stages 3, 5, 6).
2. **F-03** — After correctness fixes, rebalance starting cash/acreage or the household draw/rent so a competent crops-only agent can break even in 365 days. This needs defensible agronomic/economic reference values (external data), not an arbitrary constant (`agent-readiness/implementation-status.md` Remaining work #1).
3. Publish a **profitability floor** in `scripts/check-reference-year.ts` / `lat.md/validity-evidence#Baselines` once the economics clear it; currently no floor is enforced.
4. **F-14 / F-15** — Reject non-herd detail on `standard` at config parse; document or gate the `supplyShocks` difference so `realism_v1` changes only spatial/cohort fidelity.

## Evidence

Dispatcher probe `/tmp/opencode/probe-crops-profit.ts` (all three drivers, seed 1); `docs/reference/scripted-year-baseline.json`; root `README.md:3-7`; `lat.md/validity-evidence#Baselines`.
