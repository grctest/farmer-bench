# Stage 13 — Profit, invariants and repeatability (pumpkin)

Verdict: **Not verifiable** for economics; **Partially functional** for technical support. No fixed-seed 365-day pumpkin run was executed (probes not authorized); no crop-specific profitability claim is made. Finding IDs: PF-01, PF-02, PF-06, PF-07, PF-11.

## Evidence matrix

| Claim | Evidence | Source symbol / file:line | Class |
|---|---|---|---|
| 365-day / 1460-tick clock and four phases | Pass | `engine/clock.ts`, `engine/tick.ts#runTick`; `agent-readiness.md:113` states 1460 ticks/year (committed doc) | source-verified + committed-artifact |
| Seed 1.5 lb/ac, N 100 lb/ac, lime, crop protection, pollination contract, hand labour, freight, insurance inputs | Partial | seed/N/lime/spray/contract paths live (stages 3,5); hand labour not crop-bound (PF-07); freight via `crop-haul.ts#applyHaulWorkOrder`; insurance via `insurance-engine.ts` | source-verified |
| Gross 25,000 lb/ac × 4¢ ≈ $1,000/ac vs ~$600/ac contract estimate | Source arithmetic only | `pumpkin.json:59-68`; `crop-quality.ts:663` band; no runtime settlement, no entity-specific profit computed | source-verified (arithmetic) |
| Grade, pollination shortfall, spoilage, holding life move realised figure | Partial | grade → `settledLotPriceCents`; pollination → `settledValueFactor` (0.85–1.15 for sensitivity 1); spoilage/holding absent (PF-01) | source-verified |
| Second pumpkin season; rotation interval 2 and pathogen pressure durable | Partial | `ROTATION_INTERVAL_YEARS.pumpkin:2`, `rotationPathogenPressure` (`crop-quality.ts:567+`), `field-history.ts#rotationPenaltyForFieldZone`; 2-year path source-plausible, not runtime-verified | source-verified |
| Guard paths fail safely (late, frost, missing pollination, wet/chilled holding) | Partial | late/frost/pollution/no-hive paths live; wet/chilled holding paths absent for pumpkin (PF-01) | source-verified |
| Ledger posts once; receivables/inventory/NAV survive tick and year boundary | Pass | `ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`; `scoring.ts:454` inventory lot values, `:962` growing crop; `facade.ts#stateHash`, `persistence/snapshot-storage.ts` (remediation-state.md:15) | source-verified |
| `assertStateInvariants` covers lot ids/quantities, pollination band, stand fields | Pass | `invariants.ts#assertStateInvariants:89`, `:663-686`, `:806-809`, `:892-895` | source-verified |
| Published reference profitability flags verified bidirectionally | Pass (committed) | `README.md:3-5`, `remediation-state.md:33`, `CHANGELOG.md:3-9` — dated artifacts, not proof of today's source; seeds 1–2 unprofitable, 3 profitable in the reference | committed-artifact |

## Full trace

- **Public tool/action + exact schema.** Aggregate of `plant_field`, `spray_field`, `fertilise_field`, `apply_lime`, `manage_bees action:contract`, `harvest_field`, `manage_harvest action:book_crew`, `sell_spot`/`sell_direct`, `get_observation`, `get_upcoming_obligations`, `reflect`, `end_phase`; schemas from `tools/registry.ts#REQUIRED_TOOL_ARGS` + fallback keys.
- **Registration/availability predicate.** `TOOL_REGISTRY` (`:380`), `availableToolsForState` (`:497`), `providerVisibleTools` (`:519`), `exportToolSchemas` (`:586`); dry_run on field_work/markets/finance/etc.
- **Handler.** `createSession` → `invokeTool` (`runner/dispatcher.ts#invokeTool:798`) → `invokeToolCore` (`:881`) → `validateToolArgs` (`:1169`) → `normalizeToolArgKeys` (`:1387`) → tool handler → engine mutation.
- **Engine mutation.** `runTick` (`engine/tick.ts`) runs phase systems: `createAgronomySystem`, `runScheduler`, market/finance night passes; `crop-completion.ts` settles plant/harvest; `markets.ts#sellSpotLot` settles cash; `ledger.ts` posts entries.
- **Scheduler/Night caller.** `scheduler/index.ts#createSchedulerSystem`, `finance-system.ts#createFinanceSystem`, `labor-system.ts#runNightDomainPasses`, `automation.ts#runNightAutomations`, `market-system.ts#createMarketSystem`.
- **Persisted state + invariants.** `FarmState` fields/lots/workOrders/ledger/scoring; `assertStateInvariants` on commit; snapshots deduplicated (`snapshot-storage.ts#writeSnapshotImpl`); `stateHash` recomputed (`facade.ts#stateHash`).
- **Observation/alert.** `buildObservation` (`observe.ts#buildObservation`) projects fields, cash runway, deadlines, opportunities (≤4), NAV; `get_observation({mode:'delta'})` dispatcher route.
- **Ledger/NAV settlement.** `postLedgerEntry` balanced entries; `scoreFarmRun` (`scoring.ts`) reads balances, inventory lot values (`:454`) and growing crop (`:962`); `bankruptcyReason` shared terminal check.
- **Source symbols.** `engine/tick.ts#runTick`; `engine/scoring.ts#scoreFarmRun`, `:454`, `:962`; `engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`; `engine/state/invariants.ts#assertStateInvariants:89`; `runner/dispatcher.ts#invokeTool:798`.
- **Evidence class.** source-verified for mechanics; committed-artifact for published reference profitability; runtime-probed = none.
