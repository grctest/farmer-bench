# Stage 6 — Amendment (re-baseline plans when reality intrudes)

**Stage verdict: Partial.** Whole-farm `record_farm_plan amend:true` works and carries a proper `supersedes` chain. The per-field `record_crop_plan` path silently drops `amend`, reuses plan ids and self-references `supersedes` on a second re-filing, and destroys prior revisions. Actual planting/history diverges transparently from plans via `cropPlanLedgerVariance`/`farmPlanVariance`, so the plan never masks reality. Findings RP-02, RP-03 (Medium), RP-09 (Low).

## Evidence matrix

| Gate | Public tool/action + schema | Registration / availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state & invariants | Observation / alert | Ledger/NAV settlement | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `record_crop_plan` (no `amend` in handler input); `record_farm_plan` (`amend`, `note`); `get_field_budget`; `get_farm_plan_variance` (`planId`); `get_farm_plan_status` | `fieldWorkToolEntries` 24.7/24.8; `farmPlanToolEntries` 97.1/97.2/97.3; `phase:'M/A/E'` / `'*'`, read-only variants | `field-work.ts:1813`, `farm-plan.ts:39/87/110` | `recordCropPlan`/`recordFarmPlan`, `latestCropPlan`, `latestFarmPlan`, `farmPlanVariance`, `cropPlanLedgerVariance` | Night ceiling recompute only | `extendedSystems.cropPlans/farmPlan`; `assertCropAnimalCareState`, `assertFarmPlanState` | `get_field_budget` plan+ledgerVariance; `farmPlanAlerts` (unfiled/amended) | Plans post no cash/NAV; variance derived from ledger | `crop-plan.ts#recordCropPlan`, `#cropPlanLedgerVariance`; `farm-plan.ts#recordFarmPlan`, `#farmPlanVariance`, `#latestFarmPlan`, `#farmPlanAlerts` | source-verified |
| Executed (farm) | `amend:true` requires a prior current-year plan; else `PRECONDITION_FAILED`; new plan keeps all revisions with `revision+1` and `supersedes=previous.id` | — | `farm-plan.ts:112–118`, `129–145` | Monotonic id `FARMPLAN-{year}-{plans.length+1}` (length grows) | — | All revisions retained; `latestFarmPlan` filters superseded ids | `farmPlanAlerts` emits `farmplan:amended` | — | `farm-plan.ts#recordFarmPlan` (94–157), `#latestFarmPlan` (204) | source-verified |
| Executed (field) | Handler never includes `amend` (field-work.ts:1815–1827); engine's `plan.amend===true` branch (crop-plan.ts:327) unreachable | — | A second call still finds `prior` and writes a revision, but "amend required" can never be enforced | `retained` removes the prior; `id` from pre-removal `plans.length+1`; second re-filing reuses id and self-supersedes | — | One plan retained per field+year; prior revision destroyed | `get_field_budget` returns only the latest plan | — | `field-work.ts:1813`, `crop-plan.ts#recordCropPlan` (321–364) | source-verified |
| Effective / recoverable | `cropPlanLedgerVariance` and `farmPlanVariance` expose plan-vs-actual; `rejected` paths are non-destructive (`PRECONDITION_FAILED`, `RECORD_CAP_EXCEEDED`, `VALIDATION_ERROR`) | — | — | — | — | — | Amended plan notice with day/revision | — | `crop-plan.ts#cropPlanLedgerVariance` (249), `farm-plan.ts#farmPlanVariance` (172) | source-verified |

## Complete trace

1. **Whole-farm re-baseline.** `record_farm_plan amend:true` is forwarded (`farm-plan.ts:46`), validated against a prior current-year plan (`112–118`), and records `revision`/`supersedes` while keeping every revision (`152`). `latestFarmPlan` (`204`) removes superseded ids and selects the highest revision, and `farmPlanAlerts` surfaces `farmplan:amended`. **PASS.**
2. **Per-field gap (RP-02).** The public `record_crop_plan` handler omits `amend` when building the `CropPlanInput` (`field-work.ts:1815–1827`), so the engine's `plan.amend === true` precondition branch (`crop-plan.ts:327–329`) is dead from the tool surface. An agent that passes `amend:true` cannot distinguish "amend required" from a first filing, and `amend` is not in the tool's declared key set (`input-schema-fallbacks.json#tools.record_crop_plan`). **FAIL — RP-02.**
3. **Per-field identity (RP-03).** `recordCropPlan` computes `retained = plans.filter(c => c !== prior)` and `id = CROPPLAN-{year}-{plans.length+1}` from the full pre-removal list. After two re-filings the id repeats (`CROPPLAN-y-2`) and `supersedes` points to that same id — a self-reference — while `revision` increments. `assertCropAnimalCareState` checks uniqueness only within the one-element current array, so the state does not crash, but revision identity is ambiguous and the superseded plan is gone (contrast `recordFarmPlan`). **FAIL — RP-03.**
4. **Divergence transparency.** `get_field_budget` returns `cropPlanLedgerVariance` (planned vs realized ledger debits and inventory lot value) and `get_farm_plan_variance` returns revenue/expense/margin variances plus obligations and equity. Both derive from ledger/inventory, so actual planting/history cannot be hidden behind a plan. **PASS.**
5. **Persistence/invariants.** `MAX_CROP_PLANS=50`, `MAX_FARM_PLANS`, `assertCropAnimalCareState`, `assertFarmPlanState`, `assertTillageState` all run from `assertStateInvariants`; rejection codes are specific and non-destructive. **PASS.**

## Finding references

- RP-02 (Medium), RP-03 (Medium), RP-09 (Low).

## Limits

Runtime not re-probed. ID reuse and self-supersede are derived from the current `recordCropPlan` source; no seed/ruleset/opening scenario consumed.
