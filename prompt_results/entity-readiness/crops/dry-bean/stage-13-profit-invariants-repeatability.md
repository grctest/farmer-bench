# Stage 13 — Profit, invariants and repeatability

The dry-bean accounting path (seed, N, lime, protection, fuel, drying, freight, graded sale, receivables, NAV, invariants) is source-wired end to end, but no dry-bean season appears in the published reference and no dispatcher probe was authorized, so profitability is not verifiable.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Fixed-seed 365-day run reaches terminal state via four-phase clock | source-verified + committed-artifact | PASS (harness level) | `core/calendar.ts:1-90`; `engine/tick.ts#runTick:80-105`; `systems.ts:166-207` |
| Seed 105k/ac, N 40 lb/ac, lime, fuel, drying, freight, insurance priced | source-verified + committed-artifact | PARTIAL | `dry_bean.json:33-43,103`; `catalog/economics.ts#nitrogenCostCentsPerAcre`; `crop-completion.ts`; `storage.ts`; `logistics.ts` |
| Graded sale → cash/receivables → NAV | source-verified | PASS | `sell-spot:474-497`; `ledger.ts#postLedgerEntry:132`; `scoring.ts:452-454,488,813` |
| Invariants and snapshots survive tick/phase/year boundary | source-verified | PASS | `tick.ts:102-104`; `invariants.ts#assertStateInvariants:89`; `persistence/snapshot-storage.ts` |
| Three-year rotation memory / sunflower penalty durable across seasons | source-verified | **FAIL (DB-03)** | `crop-quality.ts:525-541,567-589`; no cross-crop pathogen |
| 2000 lb/ac × 35¢/lb ≈ $700/ac and dock/grade/spoilage move realised figure | source-verified arithmetic | PASS (mechanics), Not verifiable (profit) | `dry_bean.json:59-68`; `crop-completion.ts:868-872,1140-1185`; `market-sale-paths.ts` |
| Guard paths fail safely (late planting, wet harvest, overheat, hot bin) | source-verified | PARTIAL | late/wet PASS (`registry-work-order-planting.ts:149-161`; `market-system.ts:1061-1067`); overheat/hot-bin advisory (DB-02, DB-09) |
| Dry-bean fixed-seed profitability evidence | committed-artifact negative | NOT VERIFIABLE | `src/farmbench/runner/scripted.ts` has no `dry_bean` path; `docs/reference/scripted-year-baseline.json` seeds 1–3 generic |

## Full trace

- **Public tool/action + exact schema.** Season path uses `get_crop_guide`, `get_field_status`, `buy_seed`, `plant_field`, `fertilise_field`, `apply_lime`, `spray_field`, `scout_field`, `harvest_field`, `manage_storage`, `store_grain`, `sell_spot`/`sell_direct`, `end_phase`/`end_day`; required alternatives and alias normalization in `registry.ts:262-290`, `registry-types.ts:208-235`, `dispatcher.ts:1169,1387`.
- **Registration/availability predicate.** All single registrations with phase/domain gating; `availableToolsForState` filters livestock-only tools so a crops-only run keeps the full dry-bean surface (`registry.ts:498-517`).
- **Handler.** `invokeTool` validates args, enforces idempotency/round budgets, invokes the real handler with normalized keys, records transcript envelopes (`dispatcher.ts:798-820,881+,1169,1387`). Batch invocation rolls back on failure.
- **Engine mutation.** Per tick: `runTick` advances phase, runs agronomy → scheduler → market → finance systems in canonical order, then asserts invariants (`tick.ts:99-104`; `systems.ts:166-207`). Work orders mutate stands/soil/inventory; Night settles shrinks/finance.
- **Scheduler/Night caller.** `createSchedulerSystem` runs field work (`scheduler/index.ts`); `createMarketSystem` and `createFinanceSystem` run Night settlement (`market-system.ts:231-373`; `finance-system.ts`); `runNightDomainPasses` advances owner-only domains.
- **Persisted state + invariants.** `stateHash`, snapshot writes and ledger reads re-validate invariants (`remediation-state.md`; `persistence/snapshot-storage.ts`); NAV breakdown carries inventory, growing crops, receivables (`scoring.ts:548-601`).
- **Observation/alert.** `buildObservation` publishes opportunities/deadlines/alerts each round (`observe.ts:1669,1731`); `get_profit_levers` lists enabling tools.
- **Ledger/NAV settlement.** `postLedgerEntry` rejects unbalanced postings; `scoreFarmRun` reads cash/receivables/inventory and computes terminal NAV (`ledger.ts:132`; `scoring.ts:813,868-877`). Published reference profitability flags are checked bidirectionally by `scripts/check-reference-year.ts` (committed-artifact, not a dry-bean probe).
- **Exact source symbols.** `engine/tick.ts#runTick`, `engine/systems.ts#createStandardSystems`, `engine/scoring.ts#scoreFarmRun#computeNav`, `engine/ledger.ts#postLedgerEntry#assertLedgerBalanced`, `engine/state/invariants.ts#assertStateInvariants`, `runner/dispatcher.ts#invokeTool`, `core/calendar.ts#TICKS_PER_CROP_YEAR`.
- **Evidence class.** Harness wiring: source-verified. Reference seed figures: committed-artifact + historical. Economic result: **not verifiable** (source-only; no dry-bean path in the scripted driver, no authorized dispatcher probe).

## Gate notes

Exposed/Reachable/Executed/Observable/Settled/Repeatable PASS at harness level; Effective **PARTIAL** (rotation memory, overheating and hot-bin guards); economic gate **NOT VERIFIABLE**.

## Stage verdict

**Partially functional.** The dry-bean accounting loop is source-wired and invariant-guarded, but its cross-season pathology and profitability cannot be demonstrated, and two guard paths are advisory only.
