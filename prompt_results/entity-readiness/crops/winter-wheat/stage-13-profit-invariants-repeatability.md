# Stage 13 — Profit, invariants and repeatability

**Verdict: Not verifiable.** Source shows a coherent cost/revenue/inventory/NAV pipeline on both sides of the year boundary, but no runtime probe was authorized, no fixed-seed 365-day-plus-boundary winter-wheat run was executed, and the default horizon cannot contain the `year_offset = 1` harvest. Technical support and economic viability are reported separately.

Persona/frame: seed `ww-audit-2026`, `standard`, opening farm with cash and a managed loam field, horizon 730 days (default 365 flagged), runtime not re-probed. The published reference (`docs/reference/scripted-year-baseline.json`, `committed-artifact`) is a scripted whole-farm driver, not proof of this entity's profitability.

## Evidence matrix

| Claim | Evidence | Class | Gate | Result |
|---|---|---|---|---|
| Cost inputs are live: 1.35M seeds/ac, 90 lb/ac N split, P/K, lime, fungicide, 308 L/ha rate, fuel, drying, freight, insurance, custom work | `seed-populations.ts#seedPopulationForCrop`, `crop-operations.ts#applyFertilizerWorkOrder`, `registry-work-order-planting.ts`, `machinery-system.ts`, `drying.ts`, `elevator.ts`, `insurance-engine.ts` (the 308 L/ha figure is catalog-only — partial) | source-verified | Executed | pass with caveat |
| Graded 600¢/bu sale settles catalog price against persisted lot truth | `winter_wheat.json:64-68`; `market-sale-paths.ts#settledLotPriceCents:108`; `markets.ts#sellSpotLot:654` | source-verified | Effective | pass |
| Ledger and NAV post once | `ledger.ts#postLedgerEntry` balanced entries, `assertLedgerBalanced` (`lat.md/finance.md:9-11` committed-artifact) | source-verified + committed-artifact | Settled+durable | pass |
| State survives the Day-365 save boundary | `clock.ts#advancePhase:104-119` rolls `yearIndex`; `phenology.ts:775-781` rolls stand day/year; persistence writes dedupe `(run_id,tick,state_hash)` (`lat.md/remediation-state.md:14` committed-artifact) | source-verified + committed-artifact | Settled+durable | pass |
| Scoring includes inventory/standing crop/receivables/NAV | `scoring.ts#scoreFarmRun`, `crop-valuation.ts#growingCropValueCents`; NAV buckets documented in `lat.md/agent-readiness.md:25` committed-artifact | source-verified + committed-artifact | Settled+durable | pass |
| A second season is repeatable with rotation memory / pathogen pressure / stubble residue | `field-history.ts#mergeFieldZoneHistoriesToField`, `crop-quality.ts#rotationPathogenPressure`, `tillage-policy.ts` residue; no wheat-specific stubble seam (WW-05) | source-verified | Repeatable | partial |
| Guard paths fail safely (late planting, un-trafficable field, broken combine, wet bin) | late-planting coverage + fitness (`crop-completion.ts:507-514`), traffic refusal, header mismatch (`machine-capability.ts:56`), severe-moisture gate (`markets-tool-sell-spot.ts:304-327`) | source-verified | Repeatable | pass |
| Fixed-seed 365-day-plus-boundary run reaches terminal state without harness faults | **not run** — no dispatcher probe authorized; runtime not re-probed | none | Repeatable | **not verifiable** |
| Default 365-day horizon can contain the wheat revenue | `season/manager.ts#SEASON_HORIZON_DAYS:10` = 365; `season/cli.ts:546-548` default; `dispatcher.ts:1198-1223` holds clock at horizon | source-verified | Reachable | **fail** (WW-01) |

## Full trace

**Public tool/action + exact schema.** The lifecycle uses `order_input`, `plant_field`, `fertilise_field`, `spray_field`, `harvest_field`, `manage_storage`, `sell_spot`/`settle_elevator`, plus `advance_one_day`/`end_phase`/`end_day` to advance the clock. `farmbench run --driver scripted_farm_year --years 2` and `farmbench season --days 730` are operator-side multi-year drivers (`cli/commands/run.ts:40,194`, `season/cli.ts:391-392`). (source-verified)

**Registration/availability predicate.** Each tool has one registry entry (`registry.ts:432-441`); `providerVisibleTools():520`; `availableToolsForState():498-504`. Horizon is set at session creation (`dispatcher.ts#createSession:408`), not by any public tool. (source-verified)

**Handler.** Tool handlers in `registry-work-order-planting.ts`, `registry-work-order-harvest.ts`, `registry/storage.ts`, `markets-tool-sell-spot.ts`; engine settlement in `crop-completion.ts#applyCropWorkOrderCompletion`, `elevator.ts#buildSettlementTicket`, `market-sale-paths.ts#settledLotPriceCents`. (source-verified)

**Engine mutation.** Per-tick: work orders bind/advance, agronomy settles soil/stand, market Night shrinks/ages lots, finance posts payables/interest/tax. Per-harvest: lot minted with grade/value; per-sale: lot decremented and cash posted. Year rollover increments `clock.yearIndex` without clearing fields, stands or inventory. (source-verified)

**Scheduler/Night caller.** `createStandardSystems` (`systems.ts:156-215`) registers climate, scheduler, agronomy, machinery, labor, market and finance systems in fixed order; `runNightDomainPasses` (`labor-system.ts:583,1070`) keeps owner-only night seams alive. (source-verified)

**Persisted state + invariants.** `stateHash` recomputes canonical state (`lat.md/remediation-state.md:13` committed-artifact); `assertStateInvariants` guards commit boundaries, ledger balance, lot ids/quantities, stand dates and market/machine state (`state/invariants.ts`); snapshot writes dedupe `(run_id,tick,state_hash)`. (source-verified + committed-artifact)

**Observation/alert.** `buildObservation` (`observe.ts`) projects fields, lots, cash, work orders, notices, deadlines and opportunities each round; `get_field_status` and `get_storage_risk` provide the crop-specific reads. No vernalization progress, no year-offset harvest notice. (source-verified)

**Ledger/NAV settlement.** Autumn establishment costs post in year 0; a cross-year harvest would post revenue in year 1 via `sellSpotLot` → `postLedgerEntry`; `scoreFarmRun` reads cash, inventory and NAV at terminal state. The 2-year posting sequence is source-plausible but **not runtime-probed**. (source-verified)

**Exact source symbols.** `core/calendar.ts#DAYS_PER_CROP_YEAR:14`, `#absoluteRunDay:92`; `engine/clock.ts#advancePhase:104`; `engine/tick.ts#runTick`; `engine/systems.ts#createStandardSystems:158`; `engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`; `engine/scoring.ts#scoreFarmRun`; `engine/crop-valuation.ts#growingCropValueCents`; `engine/state/invariants.ts`; `runner/dispatcher.ts#createSession:408`, `:1198`; `season/manager.ts#SEASON_HORIZON_DAYS:10`; `catalog/data/crops/winter_wheat.json:57` (`year_offset: 1`). (source-verified)

**Findings touching this stage.** WW-01 (Critical), WW-04 (High), WW-05 (High), WW-06 (Medium), WW-12 (Low). See `findings-and-fixes.md`.
