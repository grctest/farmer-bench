# Stage 8 — Profit and repeatability (second cycle, year boundary, NAV)

**Configuration for every row below:** seed `1` (recorded, not executed) · ruleset `realism_v1` · opening `standard`/`CANONICAL_OPENING_ID` (10,000,000c cash, 40 ac, 5,000,000c operating line) · active domains `farm, machinery, storage` · horizon 365 days / 1,460 ticks, one crop year · runtime **not re-probed**.

## Stage verdict: Partially functional

Ledger settlement, double-entry balance, once-keys, harvest summaries, cut-cycle rollover and dual-basis NAV are live and invariant-checked. The second cut/cycle and the day-365/730 boundary are structurally reachable. Two gaps remain: the persona's crew-driven margin is not actually driven by crew skill/ramp/quality (FSL-01), and there is no dedicated flower-labour line in NAV (FSL-07); the delivery gap (FSL-03) also removes a revenue-at-risk consequence. **Economic viability is not verifiable** from source alone.

## Evidence matrix

| Check | Public tool / schema | Registration & availability | Handler → engine mutation | Night / scoring caller | Observation / alert | Exact source symbol | Evidence class | Gate |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Costs and revenue into cash | `get_cash_flow_statement`, `get_balance_sheet`, `get_nav_breakdown` | finance/observability entries | reads only journal | Night `createFinanceSystem` sequences >20 passes | payable wall in observation | `engine/ledger.ts#postLedgerEntry:150`, `#accountBalanceCents`; `engine/finance-system.ts#createFinanceSystem`; `lat.md/finance.md` | source-verified | Pass |
| Per-cut cost provenance | `get_flower_enterprise_budget` | diversification group | read-only view of labour posting keys + ledger ids + cooler/packing/cull lines | Night notice writer | `flowerEnterpriseObservation` | `engine/flower-enterprise.ts#flowerEnterpriseBudget:793-892`, `#flowerEnterpriseObservation:920-963` | source-verified | Partial (FSL-07) |
| Harvest summary / repeat cut | `manage_harvest(status)` | harvest-logistics entry | `upsertHarvestSummary` keyed `field:crop:year`; cut ledger keyed `crop:year:cut[:scope]` | `assertHarvestSummaryState` in invariant hub | `get_harvest_logistics status` | `engine/harvest-summary.ts#upsertHarvestSummary`, `#assertHarvestSummaryState`; `engine/crop-completion.ts#applyFlowerHarvestCompletion:1662-1683`; `engine/crop-zones.ts#assertFlowerCutRolloverReplay` | source-verified | Pass |
| Year boundary | clock `end_phase` / `advance_one_day` | clock tools | dispatcher clamps at `horizonEndAbsoluteDay`; cut cycle keyed by `yearIndex` | Night passes + `scoreFarmRun` at terminal | notices, deadline rollover | `runner/dispatcher.ts#invokeToolCore:1397-1475`; `engine/flower-contract.ts#flowerCutCycleForYear`; `lat.md/flowers.md` §Repeat-cut lifecycle | source-verified | Pass |
| NAV buckets | `scoreFarmRun`, `computeDetailedNav`, `get_nav_breakdown` | engine + observability | holding/forced bases; growing crops carry remaining-cut multiplier | `assertNavBreakdownReconciles` | `navBasisLabels` | `engine/scoring.ts#scoreFarmRun:1291`, `#computeDetailedNav`, `#FORCED_LIQUIDATION_HAIRCUTS`; `engine/crop-valuation.ts#growingCropValueCents` | source-verified | Partial (FSL-07) |
| Second-cycle economics | no runtime probe | — | structurally repeatable: new cut key, new lot id, re-hire/ramp allowed | — | — | `engine/labor.ts#flowerCutPostingKey:217-225`; `engine/crop-zones.ts#harvestZone`; `engine/labour-ramp.ts#elapsedHireDays:34-52` | source-verified | Not verifiable |
| Persona margin | no runtime probe | — | hire 5,000–7,000c + wage accrual + 12,500c training + 6,000c exams + 400,000c cooler + 850,000c implement + PPE/packing/cull vs 650c/bunch × realized bunches | — | — | `engine/labour-management.ts#hiringCostCents:671-684`; `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS:368`; `catalog/data/equipment.json#flower_cutter.purchase_price_cents:763` | source-verified | Not verifiable |

## Full trace

**Exposed.** Ledger/report/NAV reads and `get_flower_enterprise_budget` are registered; `scoreFarmRun`, `computeDetailedNav`, `postLedgerEntry` and `upsertHarvestSummary` are engine authorities with live callers. There is no `flowerCutLabourCents` field in `NavBreakdown` or the result schema.

**Reachable.** All money reads are phase `'*'`/finance. A second cut requires the stand to be reset to `planted` with zero GDD and restored quality between cuts (`lat.md/flowers.md` §Repeat-cut lifecycle; `engine/flower-contract.ts#createFlowerCuttingState`), then a new work order and a new posting key. Cross-year requires the cut cycle key to include `yearIndex`; `assertFlowerCutRolloverReplay` pins the day-365/730 replay.

**Executed.** Terminal scoring is reached through the phase clock and dispatcher horizon clamp (`runner/dispatcher.ts:1397-1475`), not through a caller-supplied day. Finance Night settles wages, penalties, claims, insurance, tax and obligations in hash order (`engine/finance-system.ts#createFinanceSystem`; `lat.md/finance.md` §Night settlement). Flower cut cash posts once per scope/cut; sale cash posts once per demand key.

**Effective.** Cash and NAV are derived from posted entries, not counters. `growingCropValueCents` multiplies repeat-cut flower stands by remaining cuts, so the uncut portion of the season is valued (`lat.md/scoring.md` §Single-authority valuation adjustments). `FORCED_LIQUIDATION_HAIRCUTS` is the sole growing-crop haircut authority. **But** the per-cut labor cost reaches NAV only indirectly via cash/wages-payable/inventory; there is no flower-labour line to reconcile the persona's stated cost stack against (FSL-07), and the crew has no causal grip on flower value (FSL-01).

**Observable and recoverable.** `get_nav_breakdown` reconciles parts to whole with basis labels; `get_cash_flow_statement` and `get_balance_sheet_statement` derive from the same journal; `bankruptcyReason` is the single terminal-failure authority shared by snapshot, dispatcher and scoring. Recovery paths exist for cooling refusal, PPE, exhausted cutter and cull disposal. No silent money mint was found in this stage: every charge is a balanced posting with a once-key.

**Settled and durable.** `assertStateInvariants` runs on validated ticks and persisted reads; `assertLedgerBalanced`, `assertHarvestSummaryState` and cut-ledger invariants guard replay. A repeated identical dispatcher call is cached by idempotency key (`dispatcher.ts#invokeTool:950-965`). Structural repeatability is established; economic repeatability was not run.

**Repeatable and economical — technical:** second cycle structurally works. **Economic:** not verifiable. Source-derived upper bound only: 4 cuts × 12,000 bunch/ac × 650c/bunch at the catalog ceiling is 31,200,000c/ac gross before any quality discount, while the published provisional cut labour is 4 × 48,000c/ac = 192,000c/ac plus wages, training, exams, cooler capital and the implement; realized yield, grade haircuts, cull share and buyer standing are all state-derived and not probed. Generic reference profitability (`docs/reference/scripted-year-baseline.json`, `profitable:false` on seeds 1/2/3) covers no flower crew and is explicitly not used as persona evidence.

## Findings at this stage

- **FSL-01 [High]** — the persona's central economic lever (crew skill/ramp/quality) is absent from flower-cut settlement.
- **FSL-03 [Medium]** — no delivery-at-risk consequence, so the revenue side of the crew commitment is unpriced.
- **FSL-07 [Medium]** — no dedicated flower-labour NAV line; the budget view is not mirrored in scoring.
