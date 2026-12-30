# Gate 9 — Settled and durable

**Verdict: Pass** (source-verified; no runtime probe). Seed premium, inputs, drying, inventory, receivables, liabilities and NAV post once and are replay-idempotent.

Run identity: seed 1 (repeat seeds 2/3), ruleset `standard`, observability `full`, detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon (730 for year-boundary); `realism_v1` for frost-pocket. Evidence: source-verified (no runtime probe).

| Element | Source-verified detail | Exact symbol |
|---|---|---|
| Seed premium paid once | Plant order carries `seedExpenseCents`; posted on completion; engine variety `seedCostCentsPerAcre = 9408`, catalog `-4%` premium via `varietySeedCostCentsPerAcre` | `crop-completion.ts#applyPlantCompletion`, `ledger.ts#postLedgerEntry` |
| Inputs / fuel / labour | Fuel and labour costs posted from the work-order completion; `provisionalCropSeedCostCents` fallback 8,970¢/ac | `crop-completion.ts`, `ledger.ts` |
| Drying / storage | `estimateDrying`, fee 4–8¢/bu, shrink 1.3–1.4%, `advanceWetHoldingClocks` and `binSpoilageLossBu` post quantity/ledger once per Night | `drying.ts`, `storage-logistics.ts`, `market-system.ts` |
| Inventory / cash / receivables | Harvest creates the lot; sale posts cash and meets receivables; `assertStateInvariants` guards ledger/cash | `crop-completion-harvest.ts`, `market-sale-paths.ts` |
| NAV | `computeNav` values opening cash + inventory + growing crop (`growingCropValueCents`) − liabilities; `scoreFarmRun` at terminal | `scoring.ts#computeNav`, `#scoreFarmRun` |
| Duplicate completion | Work orders complete once (status check), effect data not re-applied; `assertStateInvariants` runs after every `runTick` | `tick.ts#runTick`, `state/invariants.ts` |
| Replay / year rollover | `clock.advancePhase` increments year without clearing `fieldHistory`, stands, or lots; canonical state is deterministic | `clock.ts#advancePhase` |

## Notes

- `RMA_CROP_PROFILES.corn_early` is provisional (`finalPlantingDay: 155`, APH 187.2 = 195 × 0.96); `finalPlantingCoverage` voids insurance after day 155 with `FINAL_PLANTING_VOID_FACTOR = 0.7`. This is committed-artifact and not re-probed.
- `assertStateInvariants` checks finite-aware bounds, reference resolution and revenue/NAV conservation after every tick; a duplicate completion re-asserting a cost would fail the ledger balance check.
- No test/lint/typecheck was run; conclusions are source-derived.

## Verdict

Settled and durable: **Pass** for post-once semantics and replay; the economic magnitudes are provisionally calibrated (`estimate`/`low` provenance).
