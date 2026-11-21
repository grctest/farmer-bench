# Profit

**Verdict: UNGUARDED.** A fixed-seed season still loses money, and no contractor-only driver or profitability floor exists.

## Design intent

`lat.md/validity-evidence.md#Baselines` says `docs/reference/scripted-year-baseline.json` records a deterministic 365-day scripted result and is "reproducibility evidence, not a profitability guarantee" ([[lat.md/validity-evidence.md#Baselines]]). `lat.md/runner-scripts.md#Scripted farm driver` describes `runScriptedFarmYear` and the reference regeneration command. `lat.md/scoring.md#NAV and outcomes` defines the dual-basis NAV that produces the profit figure. `lat.md/agent-readiness.md#V2 re-analysis (current implemented state)` records the cross-persona "fixed-cost/yield calibration leaves every reference seed ~$50k in the red with no profitability floor" gap.

## Source trace

- `src/farmbench/runner/scripted.ts#runScriptedFarmYear` — the only shipped 365-day deterministic driver; it uses owned machinery and does not hire contractors.
- `src/farmbench/runner/lifecycle-drivers.ts#LIFECYCLE_DRIVERS` — no `contractor_only` / `custom_hire_year` driver.
- `docs/reference/scripted-year-baseline.json` — seeds 1/2/3, all `profitable: false`.
- `scripts/check-reference-year.ts` — verifies hash/outcome/harvested-lot counts; `lat.md/validity-evidence.md#Baselines` notes it "does not yet enforce a profitability floor because the shipped economics do not clear one on all fixed seeds".
- `src/farmbench/engine/profit-opportunities.ts:253` now includes a `custom_capacity` lever → `hire_contractor` and `:247` `custom_work` → `record_ancillary_income`; the prior v2 gap F10 is closed in the lever catalog, but opportunity observation still slices to four entries (`src/farmbench/engine/observe.ts:970`, `MAX_OBSERVED_OPPORTUNITIES`), so the lever can be crowded out.

## Observed (seed 1)

| Source | Number |
|---|---|
| `farmbench run --driver scripted_farm_year --seed 1` (current tree) | `outcome: completed`, `profitCents: **-5,634,594**` (~ −$56.3k), `profitable: false`, terminal `navCents: 20,951,406`, `harvestedCropLots: 1`, `soldCropLots: 1`, `cropSaleRevenueCents: 439,926`, `livestockSalesRevenueCents: 496,332`, `rentCostsCents: 900,000`. |
| Committed `docs/reference/scripted-year-baseline.json`, seed 1 | opening NAV 27,486,000c, terminal 21,936,166c, `profitCents: -5,549,834`, `harvestedCropLots: 1`. |
| Discrepancy | Current run is ~84,760c worse than the committed artifact. Concurrent edits during this audit are the likely cause; `needs runtime confirmation` whether this is a stable regression or a transient mismatch. |

No contractor-only season was run because the dead end in [dead-end-check.md](dead-end-check.md) prevents planting. A "season clears contractor quotes and remains viable" test therefore cannot be constructed from the shipped surface: a single 40-acre `till` hire costs 10,360c (plus 4,800c fuel/8 wear hours when a machine exists) and a 20-acre future `combine_harvest` booking locks 14,720c, but there is no crop revenue path that requires contractors.

## Relevance to agent-readiness-v2

- `agent-readiness-v2/README.md#Cross-cutting state in v2`: "fixed-cost/yield calibration leaves every reference seed ~$50k in the red with no profitability floor" — reproduced.
- `agent-readiness-v2/custom-hire-operator-farmer/findings-and-fixes.md#Medium` **F18** ("no custom-hire driver or profitable fixed-seed reference") — reproduced for the buyer-side persona too.
- `agent-readiness-v2/custom-hire-operator-farmer/findings-and-fixes.md#Medium` **F10** (no custom-hire lever) is now **FIXED** in `profit-opportunities.ts:247,253`, though the four-item observation cap remains a discovery risk as recorded in `agent-readiness-v2/README.md#Cross-cutting state in v2`.

## Assessment

**UNGUARDED.** The benchmark does not demonstrate a viable fixed-seed contractor-only season; the published reference is explicitly non-profitable, no alternate driver exists, and the capacity-guard persona cannot reach the revenue path at all.
