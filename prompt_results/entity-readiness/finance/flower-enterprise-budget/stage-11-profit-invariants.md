# Stage 11 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day flower year end to end: four graded cuts of each
crop, seed/plug, fertility, cutter hire, per-cut labour, cooler nights,
grading/packing/packaging, cull loss, demand-capped sales, receivables, cash and
NAV; repeat a second season to prove costs, assets and margin persist and
reconcile at the year boundary; report technical support and economic viability
separately.

## Verdict

**Not verifiable** for the full 365-day economic run (no fixed-seed dispatcher
probe was executed). Source analysis establishes partial technical support and
several defects; it does not establish enterprise profitability.

- Technical support: **Partially functional** (source-verified); see stages 1–10.
- Economic result: **not established**; no seed's flower-year profitability is
  claimed. The scripted bunch/ac gross is not used as proof of profitability.

## Persona / baseline declared

- Seed: `'3'` (reference fallback seed; lens seed list `['2','3','1']`), ruleset
  `standard`, opening scenario `standard` farm from `buildStartingState`, horizon
  365 crop-days (1,460 ticks).
- No public-dispatcher probe was authorised or run; no `bun test` or live model
  provider was used.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Fixed-seed 365-day flower run | Not run. Source offers a complete cut->cooler->sale loop, but no runtime artefact was produced in this pass | not verifiable (runtime) |
| Four graded cuts of each crop | Catalog has 4 windows for `cut_flowers` and 3 for `sunflower_flowers`; `flowerCutCycleForYear`/`cutsThisYear` persist the cut counter; zoned harvest mirrors `-cutN` lots and history; rollout replay guard `assertFlowerCutRolloverReplay` | source-verified |
| Per-cut labour | `postFlowerCutLabour` on both whole-field and zoned completion; `flowerCutLabour.postings` keyed by crop/year/cut/scope | source-verified |
| Seed/plug & fertility | live ledger + agronomy paths, but omitted from the enterprise budget (**FBE-07**) | source-verified |
| Cutter hire | `lease_machine`/`leaseMachineCostCents` and `flower_cutter` machine exist, but cost not attributed to the flower budget (**FBE-07**) | source-verified |
| Cooler nights | `postFlowerCoolerOperatingCost` posts once per structure/year/day via Night automation; cooler asset counted once in NAV | source-verified |
| Grading/packing/packaging | post-harvest `flower_grading` line and value-added bouquet/wreath/dried lines exist; costs not fully attributed (**FBE-13**) | source-verified |
| Cull loss | grade ladder + cull channel + `disposeFlowerLot` cost; partial-settlement cull has no write-down (**FBE-10**) | source-verified |
| Demand-capped sales | annual cap live at `settle_florist_demand`; bypassable at other outlets (**FBE-08**) | source-verified |
| Single cash posting | `postLedgerEntry` once-keyed; lien missing at `settle_florist_demand` (**FBE-09**) | source-verified |
| Year-boundary persistence | `flowerDemandRolloverSnapshot` keys by `${yearIndex}:${crop}:${day}`; `assertFlowerCutRolloverReplay` guards cut replay; no year-scoping in `flowerEnterpriseBudget` revenue/cooler/cull (**FBE-11**) | source-verified |
| Second-season repeatability | Cut-cycle and demand keys are year-indexed; the budget's cross-year leakage means second-season margin is not clean without **FBE-11** fix | source-verified (defect) |
| Invariants on tick/read | `assertStateInvariants` validates ledger parity, unique flower demand and cut-labour keys, lot bounds; `invariants-extra.ts` flower demand/cut labour rules | source-verified |
| Observation survives tick | `buildObservation` recomputes `flowerEnterprise` from persisted state each round; notices are stable-id deduplicated | source-verified |
| Cash/NAV reconcile | `finance.cashCents` = ledger cash balance; NAV computed from ledger-consistent state; cooler asset not double-counted | source-verified |
| Profitability | Not established; screenshot/scripted gross is not a margin; contract artifacts are not proof of today's runtime | not verifiable |

## Complete trace

- **Public tools / actions:** plant (`plant_field`), cut harvest
  (`harvest_field`/work order), hold (`manage_storage action=hold_flowers`),
  process (`process_value_added_batch`/`process_harvest_lot`), sell
  (`settle_florist_demand`/`sell_direct`), discard (`dispose_flower_lot`), read
  (`get_flower_enterprise_budget`/`get_observation`/`get_nav_breakdown`),
  advance tick (`advance_one_day`/`end_day`).
- **Schema / registration / availability:** all tools registered in
  `TOOL_REGISTRY` with phase gates; workflow can start from an opening farm
  (no hidden prerequisite for the flower loop beyond a built cooler and a hired
  cutter/crew for labour).
- **Handler / engine mutation:** the ledger is the single economic authority;
  `flowerEnterpriseBudget` aggregates it; `flowerDemand` and `flowerCutLabour`
  persist the operational counters.
- **Scheduler / Night:** `runTick` → phase systems → `dailyLaborCycle` →
  `advanceFlowerEnterpriseNight`; all cut settlements and cooler operating
  postings are once-keyed by year/day.
- **Persisted state / invariants:** `assertStateInvariants` at tick/read;
  `flowerDemand`/`flowerCutLabour` invariants in `invariants-extra.ts`;
  ledger balanced checks.
- **Observation / alert:** `flowerEnterprise` budget (revenue, cost stack,
  margin, cull share, demand headroom), cooler view, expiry/settlement notices.
- **Ledger / NAV:** one posting per sale/cost; end-of-year `computeNav` and
  `terminalNavAssessment`; `scoreFarmRun` uses them.
- **Exact source symbols:** `flower-enterprise.ts#flowerEnterpriseBudget`,
  `#flowerDemandRolloverSnapshot`, `#advanceFlowerEnterpriseNight`;
  `crop-zones.ts#assertFlowerCutRolloverReplay`; `scheduler/index.ts` seed post
  and cut completion; `labor-system.ts#runNightDomainPasses`;
  `tick.ts#runTick`; `state/invariants.ts#assertStateInvariants`;
  `scoring.ts#computeNav`, `#scoreFarmRun`, `#terminalNavAssessment`;
  `state/nav.ts#terminalNavCents`.

## What would change the verdict

A fixed-seed 365-day dispatcher run (two consecutive seasons) that:
1. plants and cuts four graded crops, holds them in a cooler, sells within the
   annual demand cap and disposes of cull;
2. reconciles the enterprise margin to ledger postings (including seed,
   fertility, labour, cutter hire, cooler, grading, packing and cull);
3. confirms NAV at year boundaries counts the cooler and grading line once and
   carries the enterprise's cash/receivables correctly.

The source defects **FBE-07…FBE-13** must be fixed and covered by positive
(profitable, fully reconciled) and negative (caller price, over-demand, lien,
cull-as-a) regression scenarios before the economic result can be claimed.
