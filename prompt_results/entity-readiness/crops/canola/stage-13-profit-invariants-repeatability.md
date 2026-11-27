# Stage 13 — Profit, invariants and repeatability

Reconciles the whole canola year into cash/receivables/inventory/NAV, tests guard paths and a second season, and states what cannot be concluded from source alone.

## Persona question

Does a fixed-seed 365-day canola path reach terminal state with all costs and the graded 1,050¢/bu sale, does a paid hive pay for itself, and do guard paths fail safely?

## Evidence matrix

| Material claim | Class | Source symbol(s) | Status |
|---|---|---|---|
| Cost surfaces exist: seed (5.5 lb/ac), 80 lb/ac N, P/K, lime, crop protection, 7 L/ha planting op, hired hive, fuel, drying, freight, insurance, custom work | source-verified | `canola.json:33-43,103`; `catalog/economics.ts#seedCostCentsPerAcre`, `#nitrogenCostCentsPerAcre:123`; `catalog/products/seed.json:118-119`; `engine/input-market.ts`; `engine/contractor-capacity.ts#bookContractor`; `engine/bees.ts` contracts | Pass |
| Graded sale → cash/receivables/inventory → NAV | source-verified | `settledLotPriceCents:108`; `markets.ts#sellSpotLot`; `marketing-contracts.ts#settleDueCollections`; `scoring.ts#scoreFarmRun:813` (inventory :452, receivables :488) | Pass |
| Ledger/invariants balanced and single-writer | source-verified | `ledger.ts#postLedgerEntry:132`, `#assertLedgerBalanced`; `state/invariants.ts:89`; `core/money.ts#assertNonNegativeInteger`; `state/catalog-reference.ts#assertNoCatalogReferences` | Pass |
| Replant/second-season rotation interval and pathogen pressure durable | source-verified | `crop-quality.ts#rotationPathogenPressure:567`, canola interval 2 `:528`; field history appended `crop-completion.ts:1286-1302`; `field-history.ts#rotationAcceptance` | Pass |
| Guard paths fail safely (cold/early, untrafficable, broken combine, damp self-heating bin) | source-verified | `timing-curves.ts#soilTemperatureGate:179`; `soil.ts#isTrafficable:630`; `registry-work-orders.ts:203` no-till refusal; `machinery.ts#machineGrounded`/`repairMachine`; `storage-logistics.ts#siloHeatingRisk:455`; `observe-alerts.ts` enabling tools | Pass |
| Paid-hive yield-up justifies cost | source-verified mechanism / **no runtime** | `bees.ts#pollinationFactor:498` (±0.15×0.7≈±10.5% for canola), `apiary` contract fee `calibrated-livestock.ts:293` (6,500–9,000¢/hive) | **Not verifiable** |
| No phantom legume credit appears in NAV after soybean/alfalfa | source-verified defect | `crop-quality.ts:354-355` +2% → `settledValueFactor` → lot value → NAV | **Fail (CAN-01)** |
| Fixed-seed 365-day canola-year can reach terminal state without harness faults | source-verified plumbing only | `createRun`/`createSession`/`invokeTool` (`runner/dispatcher.ts:355,798`), horizon guard `:1195-1223`, `runTick:80`, 1460 ticks (`core/calendar.ts:30`) | **Not verifiable** (no dispatcher probe authorized) |
| Reference year profitability is canola-specific | committed-artifact | `README.md:3`, `CHANGELOG.md:5`, `docs/reference/scripted-year-baseline.json` — whole-farm scripted driver, not canola | Not applicable |

## Full trace

- **Public tool/action + schema:** `buy_input`/`order_inputs` (seed-canola at `products/seed.json:118`), `fertilise_field`, `apply_lime`, `spray_field`, `till_field`, `plant_field`, `manage_bees`, `manage_harvest`, `harvest_field`, `manage_storage`, `haul_load`/`sell_spot`, `claim_prevented_planting`, `end_phase`/`end_day`, `get_observation`. Schemas from `tools/input-schema-fallbacks.json` cover all named keys.
- **Registration/availability:** all tools in `TOOL_REGISTRY` with `TOOL_BY_NAME` uniqueness (`:431-441`), `providerVisibleTools:520`, `exportToolSchemas:586`, `availableToolsForState:498`; `invokeTool` validates (`:1169`), normalizes (`:1387`), idempotency key (`:775`), horizon guard (`:1195-1223`), bankruptcy gate (`:1094`).
- **Handler:** tool handlers route to engine helpers; `invokeBatch` rolls back a failed batch (documented in `lat.md/tools.md`).
- **Engine mutation:** per tick `runTick` runs staged systems in `systems.ts` order: climate → scheduler → agronomy → machinery → labor → market → finance (with events/crops/animals as configured). Harvest `applyHarvestCompletion` mints the lot; sales decrement/invoice; Night finance posts cash/receivables.
- **Scheduler/Night caller:** `scheduler/index.ts#runScheduler`, `market-system.ts#createMarketSystem`, `finance-system.ts#createFinanceSystem`, `labor-system.ts#runNightDomainPasses:583`.
- **Persisted state + invariants:** `FarmState` fields/inventory/ledger/market/notices/workOrders; `assertStateInvariants:89` called at commit and persistence reads (`code-quality-improvements.md:11`); snapshot dedup `persistence/snapshot-storage.ts#writeSnapshotImpl`; `stateHash` recomputed (`facade.ts#stateHash`).
- **Observation/alert:** `buildObservation:1669`, opportunity slice (`profit-opportunities.ts#visibleProfitOpportunities`), deadlines `observe-alerts.ts#namedDeadlines`, enabling tools `noticeEnablingTool`.
- **Ledger/NAV settlement:** `postLedgerEntry:132`/`assertLedgerBalanced`; `scoreFarmRun:813` buckets inventory, receivables, cash, machinery, land, liabilities; `bankruptcyReason` shared by snapshot/dispatcher/scoring.
- **Exact symbols:** `catalog/data/crops/canola.json:33-43,103`; `catalog/economics.ts:123`; `runner/dispatcher.ts:355,775,798,1094,1169,1195,1387`; `engine/systems.ts:156-217`; `engine/tick.ts:80`; `engine/scoring.ts:452,488,813`; `engine/ledger.ts:132`; `engine/state/invariants.ts:89`; `core/calendar.ts:30`; `engine/crop-quality.ts:354,528,567`; `engine/bees.ts:498`.
- **Evidence class:** source-verified for plumbing and defects; committed-artifact for the reference baseline; **no runtime-probed claims**.

## Seven gates

| Gate | Verdict | Why |
|---|---|---|
| Exposed | Pass | Full tool surface registered. |
| Reachable | Pass | State prerequisites (cash, inventory, certification) are ordinary. |
| Executed | Pass | Systems run in fixed order; idempotency/horizon guards wired. |
| Effective | **Fail** | Phantom legume +2% reaches NAV; stand/test-weight misvaluation; specialty oil absent. |
| Observable/recoverable | Partial | Observations and alerts exist; canola-specific pollination/population signals missing. |
| Settled/durable | Pass | Ledger, inventory, NAV and invariants survive ticks and year boundary. |
| Repeatable/economical | **Not verifiable** | No fixed-seed dispatcher run executed; no canola-specific profit counterfactual. |

## Stage verdict

- Technical support: **Partial** — the harness plumbing is present and balanced; canola-specific effectiveness gaps remain.
- Economic viability: **Not verifiable from source** — the paid-hive payback, no-legume-credit NAV check and second-season profitability need a fixed-seed run, which was not authorized here.
