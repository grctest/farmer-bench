# Stage 2 — Policy and plan

**Status: Partially functional.** `set_tillage_system` persists a real policy with four live
consumers; `record_crop_plan`/`get_field_budget` round-trip an agent-authored plan. But realized
cost is attributed from only two postings (F22-01, with the prior memo-substring defect now
resolved), and the plan-id allocator collides after an amendment or a second field (F22-06).

**Audit header** — Seed `1` (no run executed); ruleset `realism_v1` (1 m grid, 2 zones on F-001);
opening `buildStartingState` (F-001 40 ac, $100,000 cash, 10-machine fleet); horizon 365 days /
1,460 ticks. Evidence: **source-verified** only.

## Persona path

The agent sets `no_till` (or `strip_till`) for F-001, records a corn plan with its own seed,
fertilizer, chemical, yield and price assumptions, and reads the budget back. Because F-001 is
zoned, the policy's per-tick residue/compaction settlement and erosion multiplier run on
`field.soil` while the zone stands use `field.zoneSoils`.

## Evidence matrix

| Gate field | Public tool/action and exact schema | Registration & availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state & invariants | Observation/alert | Ledger/NAV | Exact source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Tillage policy | `set_tillage_system`; reads `fieldId`/`field_id`, `tillageSystem`/`system` (fallback schema admits all four) | `fieldWorkToolEntries` order 24.5, `field_work`, phase `M/A/E` | Inline invoke (lines 1699–1718) | Writes `field.tillageSystem` | Read by `runScheduler` fuel pricing, agronomy per-tick settlement/erosion, `applyFieldOperationCompletion` on till, `assertTillageState` | `FieldState.tillageSystem` optional; `isTillageSystem` guards the string; invariant rejects pending forbidden orders | `get_field_status.tillageSystem`; no change alert | No posting | `field-work.ts#set_tillage_system`; `src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES`, `#tillagePolicyFor`, `#assertTillageSystem` | source-verified |
| Policy table | n/a (state consumer) | n/a | n/a | 5 systems × fuel/erosion/residue/compaction multipliers; `TILLAGE_FORBIDDEN_OPERATIONS` | Scheduler fuel/wear; agronomy erosion + `tillagePolicySettlement` each tick; work-order refusal at `registry-work-orders.ts#createOperationWorkOrder` line 967 | Field stores only the id | n/a | Lower fuel/wear for reduced/ridge/no-till passes | `tillage-policy.ts#TILLAGE_POLICIES`, `#tillagePolicySettlement` (line 140), `#tillageConflictReason` | source-verified |
| Crop plan | `record_crop_plan`; `fieldId`, `cropId`/`crop`, `plannedAcres`, `targetYieldBuPerAcre`, `seedCostCentsPerAcre`, `fertilizerCostCentsPerAcre`, `chemicalCostCentsPerAcre`, `expectedPriceCentsPerBu`, optional `notes`, `amend` | `fieldWorkToolEntries` order 24.7, `M/A/E` | `recordCropPlan` | Appends/replaces a `CropPlan` in `extendedSystems.cropPlans.plans` | None (record only) | `MAX_CROP_PLANS` 50; invariant requires non-empty unique id, known field, finite non-negative yield; `revision`/`supersedes` | Response returns `plan` and `budget` | No posting | `src/farmbench/engine/crop-plan.ts#recordCropPlan` (line 287), `#MAX_CROP_PLANS`; `assertCropAnimalCareState` (invariants-extra.ts line 466) | source-verified |
| Budget | `get_field_budget`; `fieldId`/`field_id` | order 24.8, phase `*` | `latestCropPlan` → `cropPlanBudget` → `cropPlanLedgerVariance` | Read-only | None | Reads plan + postings filtered by `posting.fieldId` | Plan, budget, `ledgerVariance` | No posting; variance is a readout | `field-work.ts#get_field_budget` (line 1931); `crop-plan.ts#cropPlanBudget`, `#cropPlanLedgerVariance` (line 249), `#postingFieldId` (line 19) | source-verified |
| Budget projection | n/a | n/a | n/a | Cost/ac = seed+fert+chemical; revenue = price×yield×acres; break-even = cost/ac ÷ yield; `assumptionOnly: true` | None | No hidden state consulted | `basis:'agent assumptions'` | n/a | `crop-plan.ts#cropPlanBudget` (line 157) | source-verified |

## Gate-by-gate assessment

**Exposed.** All three tools are registered once in `field_work` and provider-visible. With no
declared `inputSchema`, `set_tillage_system` publishes the fallback union (`action`, `fieldId`,
`field_id`, `system`, `tillageSystem`); `record_crop_plan` publishes the camelCase budget fields,
`amend`, `notes`; `get_field_budget` publishes `fieldId`/`field_id`.

**Reachable.** At the opening both mutations run in M/A/E with no cash or capacity gate. The only
reachability hazard is the state invariant: `set_tillage_system` cannot be committed while a
pending work order on that field uses a forbidden operation (e.g. a pending `till` when switching
to `no_till`). The tool does not pre-check; the dispatcher's post-handler invariant rejects it as
a generic `VALIDATION_ERROR`/`INVARIANT_VIOLATION` (F22-15).

**Executed.** `set_tillage_system` writes the field record and returns `{fieldId,system}`; bad
system → `VALIDATION_ERROR`, bad field → `UNKNOWN_FIELD`. `recordCropPlan` validates field, ids,
flower crop (bushel-only refusal), six finite non-negative numbers, `amend` requires a prior plan,
and the retained-plan cap, then appends. `get_field_budget` returns `OK` with `plan:null` when empty.

**Effective.** Policy is live: `tillagePolicyFor` is read by `runScheduler` (till fuel), agronomy
(`tillagePolicySettlement` and erosion each tick) and `applyFieldOperationCompletion`
(`residueRetention`, `compactionFactor`, lines 1889/1955). Planting/harvest do not read it —
consistent with the documented "additive to per-pass physics" claim. Plan figures are caller
assumptions only (`cropPlanBudget` consults no hidden state). The realized-cost readout now filters
`posting.fieldId`, but only the two harvest repair postings actually carry that tag, so
`realizedCostCents` and `costVarianceCents` are materially understated (F22-01).

**Observable and recoverable.** `set_tillage_system` returns the persisted value and the field
read confirms it; a bad system name is a specific `VALIDATION_ERROR`. The invariant rejection for a
pending till order names no recovery action (F22-15). `recordCropPlan` failures return codes only
with empty data.

**Settled and durable.** Plans persist in `extendedSystems.cropPlans` across ticks/phases with no
year rollover pruning until the 50-plan cap. Tillage persists on the field and is not reset at
rollover. Neither posts to the ledger. The duplicate-id path is real: after one amendment the id
`CROPPLAN-${year}-${plans.length+1}` collides with the surviving plan, and `assertCropAnimalCareState`
rejects the next legitimate call (F22-06).

**Repeatable and economical.** Repeating `set_tillage_system` is idempotent and reversible.
Repeating `record_crop_plan` after an amendment or on a second field is the failure above. The
budget has no economic authority: no plan can change cash, yield or settlement.

## Findings

- **F22-06 (Medium)** Duplicate crop-plan IDs after amendment or a second field.
- **F22-01 (Medium)** Realized cost and variance are not fully field-attributed.
- **F22-15 (Low)** Tillage switch with a pending forbidden order is a generic invariant violation
  with no recovery hint.
- **F22-19 (Low)** `set_tillage_system` description says "on later till passes" but the policy
  settles residue/compaction every tick.

## Resolved since prior audit

- The memo-substring attribution behind the prior F22-01 is fixed: `cropPlanLedgerVariance` now
  reads the structured `posting.fieldId` (`crop-plan.ts#postingFieldId`/line 263).
