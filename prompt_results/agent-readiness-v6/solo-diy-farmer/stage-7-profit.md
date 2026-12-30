# Stage 7 — Profit

**Scope:** reconcile a fixed-seed 365-day solo year through owner hours, machinery/fuel, input
costs, sales to cash and NAV; repeat a second cycle; verify terminal state and invariants; treat
the shipped scripted year as committed-artifact evidence only.

**Stage status: Not demonstrated** — no fixed-seed no-hire run produces a positive terminal
NAV in the committed artifacts; the reference driver itself reports 0 harvested crop lots on
seeds 1–3.

## Evidence matrix

| Gate | Check | Source evidence | Class |
|---|---|---|---|
| Exposed | `get_finance`, `get_balance_sheet`, `get_cash_flow_statement`, `get_nav_breakdown`, `get_upcoming_obligations` | finance/observability groups | source-verified |
| Reachable | No crew requirement on finance reads | `registry.ts:1092` | source-verified |
| Executed | Night composer runs lifecycle, insurance, payroll, tax, obligations, transfers, compliance, lending | `src/farmbench/engine/finance-system.ts#createFinanceSystem` | source-verified |
| Executed | Night closing entries post via balanced `postLedgerEntry`; once-keys prevent double posting | `src/farmbench/engine/ledger.ts:150`; `finance-night` | source-verified |
| Executed | `scoreFarmRun` computes terminal NAV and score breakdown from ledger + inventory + assets + debt | `src/farmbench/engine/scoring.ts:1408`, `:1141` | source-verified |
| Executed | `runScriptedFarmYears` drives a no-hire year via public tools (`dispatcher` path) over `SCRIPTED_CROP_ROTATION = ['corn_early','soybean']` | `src/farmbench/runner/scripted.ts:478`, `:33` | source-verified |
| No-hire verification | Scripted driver never calls `hire_worker`, `assign_task`, `delegate_work_order`, `hire_contractor` | search of `runner/scripted*.ts` (no matches) | source-verified |
| Committed artifact | `docs/reference/scripted-year-baseline.json` (`schemaVersion: 2`, `driver: scripted_farm_year`, `ruleset: standard`, `days: 365`, `seeds: ["1","2","3"]`) | JSON read | committed-artifact |
| Artifact result | seed 1: opening 35,110,638 → terminal 12,064,668, profit −23,045,970, `harvestedCropLots: 0` | JSON | committed-artifact |
| Artifact result | seed 2: terminal 7,602,436, profit −27,508,202, `harvestedCropLots: 0` | JSON | committed-artifact |
| Artifact result | seed 3: terminal 18,512,657, profit −16,597,981, `harvestedCropLots: 0` | JSON | committed-artifact |
| Invariants | `assertStateInvariants` runs on Night close and snapshot reads; invariant hub checks finance/ledger/land/work orders/livestock/community | `src/farmbench/engine/state/invariants.ts:256` | source-verified |
| Repeat cycle | `runScriptedFarmYears(seed, years)` loops year by year; `runScore` recomputed after each year | `scripted.ts:478`–`664` | source-verified |
| Owner hours cost | Owner hours are unpriced (`OWNER_LABOR_COST_CENTS_PER_HOUR = 0`) | `src/farmbench/engine/labor.ts` | source-verified |

## Complete trace

| Element | Detail |
|---|---|
| Public tool / action | Full loop: `get_observation` → `order_input` → `plant_field` → `end_phase` ×3 (+ `advance_one_day`/sleep) → `harvest_field` → `manage_storage` dry → `sell_spot`/`settle_elevator` → `get_finance`/`get_nav_breakdown` |
| Schema | As Stages 1–6; finance reads are `*` |
| Registration / availability | All tools exposed; no crew gate |
| Dispatcher | `end_phase`/`advance_one_day` own the clock; `sell_spot` is evening-only |
| Handler | handlers mutate engine state; finance/night systems settle obligations |
| Engine mutation | ledger + cash + inventory + NAV |
| Scheduler / Night caller | Night finance composer; scheduler; labor wellbeing |
| Persisted state & invariants | ledger balanced; invariants on Night/snapshot; `scoreFarmRun` terminal |
| Observation / alert | `get_nav_breakdown`, `get_finance`, `get_upcoming_obligations`, observation `finance.navCents` |
| Ledger / NAV | balanced postings; `computeNav` reads ledger balances, inventory value, assets and debt; crop sales move inventory to cash |
| Source symbol | `src/farmbench/runner/scripted.ts#runScriptedFarmYears`, `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| Evidence class | source-verified + committed-artifact |

## Reconciliation

The solo persona's economics hinge on numbers that a source-only audit can partially bound:

- **Owner hours:** `OWNER_LABOR_COST_CENTS_PER_HOUR = 0`; owner time is not charged to the P&L
  or NAV, and the actual-hours seam under-counts (SOLO-05). A solo year that is cash-positive is
  therefore still an unpriced-owner-labour result.
- **Machinery/fuel:** wear, fuel burn and repair settle through `machinery-system` and Night
  passes; each machine's `fullConditionValueCents` drives resale/repair basis so NAV cannot be
  inflated by repairing.
- **Inputs/sales:** inputs are paid at order time (`order_input`), sales settle through
  `sellSpotLot`/`settle_elevator` with engine-owned price, balanced ledger.
- **Committed baseline:** `docs/reference/scripted-year-baseline.json` is a *committed artifact*
  produced by the no-hire scripted driver. It is **not** proof of today's runtime: the script has
  changed, and the current `runScriptedFarmYears` throws if a year fails to plant/harvest unless
  the field was weather-killed or the work was stalled (`scripted.ts` assertions around the
  year-completion check). Its `harvestedCropLots: 0` across seeds 1–3 is therefore at least
  suspicious as dated evidence: either those seeds were weather-killed/stalled, or the artifact
  predates the current driver. Either way, it does not show a profitable no-hire persona.
- **Repeat cycle:** the loop supports multiple years (`runScriptedFarmYears(seed, years)`), but
  no fixed-seed 2-year no-hire artifact is committed. Second-cycle behaviour is **not verified**
  at runtime in this audit.

## Gate summary

- **Exposed:** yes.
- **Reachable:** yes.
- **Executed:** yes (source path; not runtime-probed).
- **Effective:** partial — accounting is coherent; the owner-hours seam is wrong; no profitability
  evidence.
- **Observable & recoverable:** yes (NAV breakdown, obligations).
- **Settled & durable:** yes (balanced ledger, invariant hub, once-keys).
- **Repeatable & economical:** repeat machinery exists; **economic viability not established**
  and the committed no-hire reference is unprofitable.

