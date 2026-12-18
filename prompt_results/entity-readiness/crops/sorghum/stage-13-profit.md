# Stage 13 — Profit, invariants and repeatability

**Result: not verifiable** (no runtime run executed). Gates E/R/X/F/O/S pass;
P not verifiable.

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| Per-acre costs reconcile through work orders | `scheduler/index.ts#postWorkOrderCosts`, `machinery.ts#dieselQuoteCentsPerL`, `input-market.ts#placeInputOrder`, `crop-operations.ts#applyFertilizerWorkOrder`/`#applyLimeWorkOrder` | source-verified |
| Graded 450¢/bu sale, receivables, inventory, NAV | `market-sale-paths.ts#settledLotPriceCents`, `elevator.ts#buildSettlementTicket`, `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun` / `#collectRawSums` | source-verified |
| Single-source tick + invariant sweep | `tick.ts#runTick` → `assertSummaryInvariants`, `assertStateInvariants`, `assertLedgerBalanced` | source-verified |
| Survival across tick/phase/year boundary | `state/invariants.ts`, `harvest-summary.ts#assertHarvestSummaryState` (4-year retention), `scenario.ts` year rollover | source-verified |
| Rotation memory / pathogen pressure durable | `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`, `#rotationPathogenPressure`, `field-history.ts#rotationAcceptance` (4-season bound) | source-verified |
| Guard paths fail safely | `elevator.ts#assertLotSaleable`, `tillage-policy.ts#tillageConflictReason`, `machine-capability.ts#machineCapabilityVerdict`, `market-sale-paths.ts#saleRefusalFor` | source-verified |
| Hot/dry sorghum beats corn; good-site corn wins | Structural support from `WATER_STRESS_KY` (0.65 vs 1.3/1.5) and 38 °C vs 30 °C ceiling; **no measured economic comparison** | not verifiable |
| Second 365-day season replay | No run executed; no season-level economic artifact for sorghum | not verifiable |

## Full trace

- **Public tools.** The whole sorghum-relevant surface participates: `order_input`,
  `start_work_order`/`activate_work_order`, `plant_field`, `fertilise_field`,
  `spray_field`, `manage_storage`/`dry_batch`, `harvest_field`, `sell_spot`,
  `settle_elevator`, `get_nav_breakdown`, `end_phase`/`end_day`.
- **Registration/availability.** `tools/registry.ts#TOOL_REGISTRY` →
  `providerVisibleTools` → `availableToolsForState` → `runner/dispatcher.ts#invokeTool`
  (call-id length, serializability, size, three-strike lock, phase/interactive gates,
  external-labor/dry-run, prerequisites, bankruptcy, closed schema, idempotency).
- **Handlers.** Every mutation handler returns a replacement `FarmState`; dispatcher
  commits only after validation and once-key checks.
- **Engine mutation.** `runTick` advances the clock and runs the 16 systems in
  `CANONICAL_SYSTEM_ORDER`; `agronomy`, `scheduler`, `markets`, `finance`, `scoring`
  and `observation` carry the sorghum loop.
- **Scheduler/Night caller.** `createSchedulerSystem`, `createMarketSystem`,
  `createFinanceSystem`, `phenology#advanceCropStandTick` Night closer; Night finance
  order is part of run identity (`finance-system.ts#createFinanceSystem`).
- **Persisted state/invariants.** Ledger journal, `finance.cashCents`, receivables,
  inventory lots, `HarvestSummaryRecord` (key `fieldId:cropId:yearIndex`,
  `HARVEST_SUMMARY_RETENTION_YEARS = 4`), `FieldHistoryRecord` (4 seasons);
  `assertStateInvariants` after every tick (or Night-close cadence with `validate:false`).
- **Observation/alert.** `buildObservation` publishes cash runway, payable wall,
  opportunities, deadlines, alerts and NAV basis each round; `get_nav_breakdown`
  publishes the component table.
- **Ledger/NAV.** `postLedgerEntry` is the only money authority;
  `scoreFarmRun` reads ledger-derived balances plus inventory/standing crop.

## Verdict split

- **Technical support:** functional in source — the full 365-day loop, guard paths,
  invariants and multi-year persistence have live callers for sorghum.
- **Economic viability:** **not established**. No fixed-seed 365-day sorghum run was
  executed, and no sorghum-vs-corn hot/dry-site pair was measured. The central thesis
  (sorghum outperforms corn on hot/dry ground, corn wins on a good site) is a
  structural consequence of the shallower Ky and higher heat ceiling, but no
  profitability number can be claimed from source alone. Reference profitability
  and the scripted reference lane are explicitly not evidence for this entity.
- **Not re-probed by operator instruction:** dispatcher probe, tests, live provider.
