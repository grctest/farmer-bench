# Stage 13 — Profit, invariants and repeatability (`sunflower`)

Verdict: **not verifiable** in this source-only audit. Persona seed 42 / realism_v1 / standard
opening / 365-day horizon (mirrored 730-day season for rotation reasoning). Claims are
source-verified structural facts; no runtime result is claimed.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Full cost stack posts through work orders / Night | `registry-work-orders.ts`, `crop-completion.ts`, `agronomy-charges.ts#settleAgronomyCharges`, `finance-night.ts`, `lat.md/finance.md` | source-verified |
| Graded 25¢/lb sale, receivables, inventory, NAV | `market-sale-paths.ts#settledLotPriceCents`, `markets.ts#sellSpotLot`, `scoring.ts#scoreFarmRun` (inventory/receivables/cash NAV) | source-verified |
| Ledger balances and invariants survive the tick | `ledger.ts#postLedgerEntry`, `assertLedgerBalanced`, `tick.ts#runTick`, `state/invariants.ts#assertStateInvariants:247` (cash = ledger cash) | source-verified |
| Rotation interval 2 and Sclerotinia pressure durable across years | `crop-quality.ts#ROTATION_INTERVAL_YEARS:1685`, `#rotationPathogenPressure:1722`; `field-history.ts` 4-season bound; `harvest-summary.ts` 4-year retention | source-verified |
| Stubble/residue state durable | `STUBBLE_RESIDUE_FRACTION`, `RESIDUE_FACTOR_BY_CROP.sunflower=0.5`; field history / residue stamps persist across boundary | source-verified |
| Guard paths fail safely (late planting, untrafficable field, broken combine, damp self-heating bin) | `timing-curves.ts#finalPlantingCoverage`, `soil.ts#isTrafficable`, `harvest.ts#rockIngestionOutcome` (downtime sets readyTick/outOfService), `storage-logistics.ts#siloHeatingRisk` + shrink | source-verified |
| Hive boost vs realised yield can be measured (lens absent) | live pollination (`agronomy.ts:1401`, `crop-completion-harvest.ts:1323`); no paired economics lane → SF-03 | source-verified |
| 0.9 final-stand now reaches yield (resolved) | `crop-completion.ts:1025-1026,1058` | source-verified |

## Complete trace

- **Public tool / action + schema:** work-order booking/activation verbs for plant, fertilize,
  spray, harvest, hire hive/contractor, dry, haul, sell; read tools `get_field_status`,
  `get_ledger`/`get_balance_sheet`, `get_farm_status`, `get_harvest_status`, `get_storage_status`,
  `get_rotation_status`. All registered once in `TOOL_REGISTRY`, phase/domain gated.
- **Registration / availability:** `providerVisibleTools` / `exportToolSchemas` expose a single
  closed schema per tool; `availableToolsForState` gates inventory/cash/capacity/certification;
  `validateToolArgs`/`normalizeToolArgKeys` admit aliases without forging values; `invokeTool`
  routes to the real handler. Static reading only — not executed.
- **Handler / engine mutation:** each booking binds or queues and settles once per order id;
  costs and revenues post through `postLedgerEntry`; inventory/receivables mutate at sale;
  `runTick` runs systems (agronomy, market, finance, scheduler) in order.
- **Scheduler / Night caller:** Night closes markets, ages storage quality, stamps co-storage
  risk, accrues upkeep/obligations, settles claims and replays overdue markers; year rollover
  preserves field history, zones, harvest summaries and lot storage records.
- **Persisted state / invariants:** cash = ledger balance, non-negative safe quantities, lot
  holds and residue tests validated, harvest-summary net reconciliation, pollination-factor
  bounds; `assertStateInvariants` called at tick boundaries.
- **Observation / alert:** `get_balance_sheet`/NAV breakdown with valuation bases, deadline wall,
  opportunity/alert feeds (`profit-opportunities.ts`), enabling tools for blocked work.
- **Ledger / NAV:** `scoreFarmRun` folds cash, inventory, receivables, standing crops and assets
  into holding and forced-liquidation NAV; the sale path is the cash authority; bankruptcy uses
  liquidation basis.
- **Exact source symbols:** as in matrix.

## Repeatability reasoning (source-derived, not executed)

- **Second season:** a sunflower→sunflower (or sunflower→dry_bean) succession inside the 2-year
  interval raises `rotationPathogenPressure` and is multiplied into management quality; a
  favourable legume predecessor grants the +2% credit. Field history retains four seasons, so
  the pressure is durable across the day-365→366 boundary.
- **Guard paths:** late planting is committable but `void_uninsured` (0.7); an untrafficable field
  is blocked with a reason; rock ingestion takes a combine out of service (`readyTick`/`
  outOfService`); a damp oilseed bin self-heats with a real one-night shrink and `manage_storage`
  enabling tool.
- **Hive economics:** the boost is live but no shipped lane proves the paid hive's marginal
  yield exceeds its cost (SF-03). Ignoring pollination leaves a published shortfall on
  `get_field_status`, but the cash consequence is not quantified by a fixed-seed comparison.

## Verdict rationale

**Technical support:** present and source-verified (the loop is wired end to end with single
authorities and invariants). **Economic viability:** not established — no fixed-seed 365-day
run was executed, and the prompt forbids inferring crop profitability from the scripted
reference or a single seed (SF-04). No runtime dispatcher probe was run; a terminated-state
run cannot be claimed from static source alone. This stage is therefore **not verifiable**, not
"not functional".
