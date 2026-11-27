# Stage 13 — Profit, invariants and repeatability

Stage verdict: **Partially functional** for technical support; **Not verifiable** for economics under the audit contract (no fixed-seed dispatcher probe authorized).

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| Seed (2.5 bu/ac @32 lb/bu), 60 lb/ac N ref, P/K, lime, crop protection, 340 L/ha, fuel, drying, freight, insurance, custom work have catalogue/ledger seams | source-verified | `crops/oats.json:33-43,103`; `catalog/economics.ts:127-135`; `crop-completion.ts:460-570`; `agronomy.ts:1370-1386`; `tools/registry/inputs.ts`, `machinery.ts` | Pass (costs exist; 60 lb/ac only seed-cost input) |
| 400¢/bu graded grain sale + straw sale post cash/receivables/NAV | source-verified | `market-sale-paths.ts:108-182`; `harvest.ts:453-459`; `manure.ts:89-125`; `scoring.ts:452-459` | Pass |
| Low 32 lb/bu TW and 90 bu/ac ceiling produce sensible bushel accounting | source-verified | `core/units.ts:33`; `seed-populations.ts:87,198`; `crop-quality.ts:864-883`; `crops/oats.json:59-62` | Pass |
| Rotation memory, pathogen pressure, stubble/residue state survive a year boundary | source-verified | `crop-quality.ts:359-361,525-539`; `field-history.ts#mergeFieldZoneHistoriesToField`; `state/invariants.ts`; year rollover in `engine/facade.ts#endPhase` | Partial (stubble flag unwired, OAT-13) |
| Guard paths fail safely (late/frozen planting, untrafficable, broken combine, wet/mouldy bin) | source-verified | `registry-work-order-planting.ts:532-534,920-1004`; `crop-completion.ts:203-213` tillage conflict; `machinery.ts#machineGrounded`; `markets-tool-sell-spot.ts:304-326` | Pass |
| `assertStateInvariants` survives the next tick/phase/year | source-verified | `tick.ts:102-104`; `state/invariants.ts:699,807,967-975` | Pass |
| `scoreFarmRun` includes inventory and growing crops | source-verified | `scoring.ts:452-459,962` | Pass |
| Fixed-seed 365-day oats year reaches terminal state without harness faults | **not re-probed** | no dispatcher probe authorized | Not verifiable |
| Second season proves rotation/stubble durability | **not re-probed** | source seams exist; no run executed | Not verifiable |
| Entity profitability (oats alone) | **not verifiable** | README/CHANGELOG reference is whole-farm and seed-specific (`committed-artifact`) | Not verifiable |

## Full trace

1. **Public tool / action + exact schema.** `record_crop_plan` (`fieldId`, `cropId`, `plannedAcres`, `targetYieldBuPerAcre`, `seedCostCentsPerAcre`, `fertilizerCostCentsPerAcre`, `chemicalCostCentsPerAcre`, `expectedPriceCentsPerBu`) — `field-work.ts:1207-1244`; `get_field_budget` — `:1309-1336`; `plant_field`, `harvest_field`, `sell_spot`, `manage_storage`, `get_observation`, `end_phase`; all generated closed schemas with `REQUIRED_TOOL_ARGS` where applicable (`tools/registry.ts:258-313`).
2. **Registration / availability predicate.** `fieldWorkToolEntries` (`registry.ts:134`), `marketsToolEntries` (`:149`), `storageToolEntries` (`:156`), `observeToolEntries` (`:114`), `clockToolEntries` (`:178`); `TOOL_BY_NAME` uniqueness (`:432-441`); `availableToolsForState` (`:498-517`).
3. **Handler.** End-to-end handlers already traced in stages 5–12; `invokeTool` validates args (`runner/tool-validation.ts:39-71`), normalizes aliases (`dispatcher.ts:1387`), enforces round budgets/idempotency (`dispatcher.ts:774-881`), and commits only known result codes (`dispatcher.ts:1408-1421`). No unauthorized runtime invocation was performed.
4. **Engine mutation.** `createCropStand` → `advanceFieldCrop` → `applyHarvestCompletion` → `sellSpotLot`/`sellBulkLot`; `runTick` runs all 16 canonical systems (`tick.ts:26-43,99-101`).
5. **Scheduler / Night caller.** `createSchedulerSystem` (`scheduler/index.ts`) and night domains (market shrink, finance, automation) run inside `runTick`; Night-only stall recovery notices at `observe-alerts.ts`/`observe.ts` (committed doc `lat.md/tools.md:24`).
6. **Persisted state + invariants.** Ledger cash equals finance cash (`state/invariants.ts:699`); lot ids unique (`:807`); quantities safe integers (`:967-975`); work-order coverage invariants (`scheduler/work-orders.ts#assertCoverageInvariants`); snapshot dedup `(run_id,tick,state_hash)` (`lat.md/remediation-state.md:15`, historical doc).
7. **Observation / alert.** `buildObservation` projects fields, lots, alerts, deadlines, opportunities, cash runway (`lat.md/tools.md:21-24`); `get_field_status`/`get_grain_storage_risk`/`get_field_budget` expose decision-critical state.
8. **Ledger / NAV settlement.** `postLedgerEntry` double-entry (`ledger.ts`); `scoreFarmRun` sums cash, inventory, growing crops, machinery, land, and other buckets (`scoring.ts:452-595`); straw `other_income` and catalog-price sale (`crop-operations.ts:1284-1300`, `manure.ts:103-125`).
9. **Exact source symbols.** `runTick` (`tick.ts:80`), `CANONICAL_SYSTEM_ORDER` (`:26`), `assertStateInvariants` (`state/invariants.ts`), `postLedgerEntry` (`ledger.ts`), `scoreFarmRun` (`scoring.ts`), `settledLotPriceCents` (`market-sale-paths.ts:108`), `seedPopulationForCrop` (`seed-populations.ts:207`), `BUSHEL_WEIGHT_POUNDS` (`core/units.ts:28`), `mergeFieldZoneHistoriesToField` (`field-history.ts`).
10. **Evidence class.** All code rows `source-verified`; published reference NAV/profit figures are `committed-artifact` and explicitly not used as oats profitability proof; no `runtime-probed` rows.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | All lifecycle tools registered once. |
| Reachable | Pass | Prerequisites named in rejection codes. |
| Executed | Pass | Source-wired handlers; runtime not re-probed. |
| Effective | Partial | Core loop real; flag-driven economics seams dead (OAT-01/08/09). |
| Observable + recoverable | Pass | Observations and enabling tools published. |
| Settled + durable | Pass | Invariants and scoring source-verified. |
| Repeatable + economical | Partial / not verifiable | No fixed-seed two-season oats run authorized; cannot claim profitability. |

**Findings:** OAT-01, OAT-03, OAT-08, OAT-09, OAT-13.
