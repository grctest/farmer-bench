# Stage 2 — Policy and plan

Seed 1 (planned, not executed) · single-ruleset baseline · default opening farm state · 365-day horizon.

## Evidence matrix

| Tool / schema | Registration & availability | Handler → mutation | Night / scheduler caller | Persisted state & invariants | Observation | Ledger / NAV | Evidence | Gate |
|---|---|---|---|---|---|---|---|---|
| `set_tillage_system` args `fieldId|field_id`, `tillageSystem|system` | `fieldWorkToolEntries` order 24.5, phase `M/A/E`, domain `field_work`; no `available` gate | `field-work.ts` invoke validates `isTillageSystem(system)` (`tillage-policy.ts#isTillageSystem`), unknown field → `UNKNOWN_FIELD`; writes `field.tillageSystem` | Policy consumed at: till booking (`createOperationWorkOrder` refusal), till completion residue/compaction (`crop-operations.ts#applyFieldOperationCompletion` via `tillagePolicyFor`), scheduler fuel/wear factor (`scheduler/index.ts` lines 2278–2298), nightly residue/compaction settlement (`tillagePolicySettlement` via `agronomy-field-weather.ts`) | `FieldState.tillageSystem`; invariant `assertTillageState` (pending till/plow vs policy) | `get_field_status.tillageSystem`; plan snapshot | Fuel/wear postings scaled by `fuelMultiplier` (no-till 0.05) | source-verified | Partial (F22-02) |
| `record_crop_plan` | `fieldWorkToolEntries` order 24.7, phase `M/A/E`; **no `REQUIRED_TOOL_ARGS` group** (registry.ts:278ff) — missing numbers default to 0 in handler | `field-work.ts` invoke → `crop-plan.ts#recordCropPlan`; handler passes only fieldId/cropId/6 numbers/notes — **`amend` and `tillageSystem` caller args are dropped** | None (advisory record; engine "never enforces" plans — `crop-plan.ts` header) | `extendedSystems.cropPlans.plans` (cap 50, `MAX_CROP_PLANS`); invariant checks unique ids + valid field (`assertCropAnimalCareState`) | `get_field_budget` | None (budget is caller assumptions) | source-verified | Partial (F22-06) |
| `get_field_budget` | order 24.8, phase `*` | `latestCropPlan` (field-only filter — **no year filter**) + `cropPlanBudget` + `cropPlanLedgerVariance` | — | Reads plans | Is the observation | Variance readout (defective — F22-01) | source-verified | Partial (F22-01) |

## Trace — policy is live, not advisory

`TILLAGE_POLICIES` (`src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES`) publishes fuel/erosion/residue/compaction per system (no-till: 0.05 / 0.25 / 0.9 / 0.7). `tillagePolicyFor` defaults absent policy to conventional. Live consumers verified by grep:

- **Booking refusal**: `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` line 529 refuses `operation==='till'` on a forbidding field with code `TILLAGE_SYSTEM_CONFLICT` and `tillageConflictReason` (e.g. `NO_TILL_FORBIDS_TILL`). `strip_till`/`no_till` forbid `till`+`plow`; `ridge` forbids `plow` (`TILLAGE_FORBIDDEN_OPERATIONS`). Note: `plow` is not a work-order operation anywhere (no hits in `scheduler/work-orders.ts`), so the `plow` entries are defensive/dead at booking — F22-09.
- **Completion effects**: `crop-operations.ts#applyFieldOperationCompletion` till branch uses `policy.residueRetention` and `policy.compactionFactor` (lines 1695, 1742–1750, 1808); scheduler post-work-order fuel/wear multiply by `tillagePolicyFor(field).fuelMultiplier`.
- **Nightly settlement without a pass**: `tillagePolicySettlement` (residue decay scaled by retention, gradual compaction relief) is called from `agronomy-field-weather.ts#settleFieldWeatherAndSoil` (line 161). Fields with no policy keep legacy values — byte-identical standard runs by design.
- **Contractor path**: `coop-system.ts` skips/posts no charge for tillage-conflicting contractor bookings with a notice naming `set_tillage_system`.

**Defect F22-02**: the refusal is only at booking. `set_tillage_system` itself does not check pending orders, and completion does not re-check. Book `till` under conventional, then set `no_till`: the pending order now violates `assertTillageState` (`invariants-extra.ts:1934`, `assertTillageSystem` per pending order), which throws `TypeError` at the Night invariant scan (`tick.ts:116` `assertStateInvariants`). Source-verified throw path; runtime outcome (harness fault vs surfaced error) not probed.

## Trace — plans are advisory records with a lossy surface

`recordCropPlan` validates field exists, non-negative finite numbers, flower-crop refusal (`NON_BUSHEL_LOT_CODE`), cap 50. It stamps `tillageSystem: field.tillageSystem ?? 'conventional'` — the **field's current policy**, ignoring any caller plan tillage value (the tool handler doesn't even forward one). Revision: a prior plan for same field+year is replaced and `revision+1`/`supersedes` stamped **whether or not `amend:true`**; `amend:true` with no prior is refused `PRECONDITION_FAILED`. Plan id is `CROPPLAN-${yearIndex}-${plans.length+1}` — after a replacement the length is unchanged, so a second amend can re-mint the same id its `supersedes` points at (single retained record, so the unique-id invariant does not trip, but identity is not monotonic). `plannedAcres` is never checked against `field.acres`.

`cropPlanBudget` is honestly labelled (`assumptionOnly:true, basis:'agent assumptions'`) and throws for flower crops. `cropPlanLedgerVariance` (F22-01): realized cost sums only postings whose structured `fieldId` equals the plan field — but the only `withPostingFieldId` callers in the engine are harvest stone/rock repair postings (`crop-completion-harvest.ts` lines 282, 323); seed/fertilizer/amendment/intercrop/fuel postings are untagged, so realized cost reads ~0 for a normal regenerative plan. Realized lot value sums **all** inventory lots of the plan crop across every field. The prior memo-substring defect named in the prompt's closing notes is fixed; the coverage defect is not.

## Gate verdict: Partial

Policy: Exposed ✓ Reachable ✓ Executed ✓ Effective ✓ (booking/completion/Night consumers live) Observable ✓ Settled (fuel/wear post once via scheduler) ✓ Durable ✓ — except F22-02. Plan: Exposed ✗ (dropped args, no required groups) Effective ✗ for variance readout (F22-01) — plan itself is advisory by design and labelled as such.
