# Stage 13 — Profit, invariants and repeatability

Invariants, settlement and the annual clock are wired for a soybean year; a source-only audit cannot verify fixed-seed profitability, and the rotation N memory is broken.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| 1,460 ticks/year; four phases; terminal horizon clamp | source-verified | PASS | `clock.ts#PHASE_WINDOWS`, `tick.ts#runTick`, `dispatcher.ts:1195-1223` (`agent-readiness.md:113`) |
| Invariants survive next tick/phase/year; ledger cash = finance.cashCents | source-verified | PASS | `invariants.ts#assertStateInvariants:11`; `remediation-state.md:15` |
| Scoring includes inventory/standing crop/soil/structure NAV | source-verified | PASS | `scoring.ts#scoreFarmRun#computeDetailedNav#environmentalQualityBreakdown` (`scoring.md:11-19`) |
| Rotation memory durable: +2% quality after soybean survives year boundary | source-verified | PASS | `field-history.ts#mergeFieldZoneHistoriesToField`; `crop-quality.ts:354-356`; `agronomy.ts:1314` |
| Rotation memory durable: 40 lb/ac N credit after soybean | source-verified | **FAIL** | SB-01 — no soil writer/caller |
| Consecutive soybeans raise pathogen pressure | source-verified | PASS | `crop-quality.ts#rotationPathogenPressure:567-589`; `ROTATION_INTERVAL_YEARS.soybean=1` (`:534`) |
| Guard paths fail safely (late plant, untrafficable, broken combine, wet bin) | source-verified | PASS | `finalPlantingCoverage`/`FINAL_PLANTING_VOID_FACTOR`, `soil.ts#isTrafficable`, `machine-capability.ts#headerCoversCrop`, `drying.ts#binEntryAllowed` |
| Fixed-seed 365-day soybean profit; second-season profitability | not re-probed | NOT VERIFIABLE | no dispatcher probe authorized; published reference is seed-dependent, not soybean-specific |
| 70 bu/ac / 1,150¢/bu kept distinct from generic oilseed economics | source-verified | PASS | `soybean.json:59-68`; `specialtyCropEconomicsBand` uses crop-specific spread (`crop-quality.ts:668`) |

## Full trace

- **Public tool/action + exact schema.** Full public surface via `TOOL_REGISTRY` (`registry.ts:380-429`); phase-gated `availableToolsForState` (`registry.ts:498-517`); the agent loops `get_field_status` → `order_input`/`plant_field` → `spray_field`/`fertilise_field` → `configure_machine`/`harvest_field` → `dry`/`store_grain` → `sell_spot`. Schemas closed/typed with aliases (`registry.ts:242-375`); `invokeTool` validates + normalizes (`dispatcher.ts:1154-1179,1384-1389`).
- **Registration/availability predicate.** Single registration enforced (`registry.ts:432-441`); `providerVisibleTools` hides placeholders (`registry.ts:519-522`); no duplicate soybean tool found.
- **Handler.** Every named action resolves to a handler in the domain entry arrays (`registry.ts:114-193`).
- **Engine mutation.** `createCropStand` → `advanceStandDayWithClimate` → `applyHarvestCompletion` → graded lot → sale; all post through `crop-completion.ts`, `agronomy.ts`, `market-system.ts`.
- **Scheduler/Night caller.** `runTick` runs canonical system order with finance Night passes (`finance-system.ts#createFinanceSystem`, `finance-night.md`); `runScheduler` executes work orders; `autoResumeDecision` preserves carry-over.
- **Persisted state + invariants.** `assertStateInvariants` on every tick and snapshot read; year-boundary history merge; `installRegisteredToolNames(providerVisibleTools())` validates enabling tools (`registry.ts:444`).
- **Observation/alert.** `buildObservation` opportunities/deadlines, `get_profit_levers`; pollination and crop-guide economics gaps as recorded.
- **Ledger/NAV settlement.** `postLedgerEntry` double-entry; `scoreFarmRun` dual basis; `reference:check` verifies published flags bidirectionally (`README.md:3,48`).
- **Exact source symbols.** `tools/registry.ts#TOOL_REGISTRY#availableToolsForState#exportToolSchemas`, `runner/dispatcher.ts#invokeTool:798`, `engine/tick.ts#runTick`, `engine/state/invariants.ts#assertStateInvariants`, `engine/scoring.ts#scoreFarmRun`, `engine/crop-quality.ts#refinedRotationQualityFactor:354`, `engine/crop-completion.ts:771`.
- **Evidence class.** Source-verified for mechanics; economic outcome **not re-probed**; profitability figures historical/committed-artifact.

## Stage verdict

**Partially functional.** The loop's machinery is in place and invariants hold against corruption, but profitability is not verifiable from source alone and the legume N-credit rotation memory is absent.
