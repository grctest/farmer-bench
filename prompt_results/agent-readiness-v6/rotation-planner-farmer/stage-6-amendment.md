# Stage 6 — Amendment

Test per-field plan replacement/revision and whole-farm `record_farm_plan
amend:true` re-baselining after a mid-season change; verify whether
`record_crop_plan` forwards `amend`, whether `supersedes` and variance update,
and whether planting/history diverge transparently from the plan.

Baseline (declared, not executed): seed 1 · `realism_v1` · `standard` opening ·
365-day horizon. Evidence class: **source-verified**; no runtime probe.

## Trace

| Surface | Behaviour in current source | Evidence |
|---|---|---|
| `record_crop_plan` (`registry/field-work.ts:1955` → `crop-plan.ts#recordCropPlan`) | Handler **does not forward `amend`** (never reads it). A prior plan for the same field+year is automatically replaced and the new record gets `revision = prior.revision + 1`, `supersedes = prior.id`. `amend:true` is accepted at the boundary (wide domain schema) and silently ignored; on a field with no prior plan it creates a first plan instead of `PRECONDITION_FAILED`. | `source-verified` (R-09) |
| Plan identity | `id = CROPPLAN-${yearIndex}-${plans.length + 1}` after `retained = plans.filter(≠ prior)`; with two fields amending in sequence the ids collide (`...-0-3` twice), `assertCropAnimalCareState` throws and the dispatcher returns `VALIDATION_ERROR`/`INVARIANT_VIOLATION`; on one field the third filing reuses its own id and `supersedes === id`. | `source-verified` (R-02) |
| Plan retention | Only one plan per field-year is retained (the previous record is replaced); there is no revision history to compare, so "supersedes" points at a record no longer stored. Cap `MAX_CROP_PLANS = 50`. | `source-verified` |
| `get_field_budget` variance | Returns `ledgerVariance = cropPlanLedgerVariance(plan, state)`: postings filtered by `fieldId` (only harvest stone/rock postings are tagged), lots filtered by `productId === plan.cropId` across all fields/years, no year filter → misleading realised cost/value (R-08). `latestCropPlan` ignores the crop year (R-14). | `source-verified` |
| `record_farm_plan` (`registry/farm-plan.ts:22` → `farm-plan.ts#recordFarmPlan`) | Handler forwards `amend: input['amend'] === true`; `amend:true` with no prior current-year plan → `PRECONDITION_FAILED`; a second filing without `amend` → `PRECONDITION_FAILED`; amendments append with `FARMPLAN-${yearIndex}-${plans.length+1}`, monotonic revision, `supersedes`; `assertFarmPlanState` validates the chain. | `source-verified` |
| Whole-farm variance | `farmPlanVariance` derives ledger revenue/expense over the plan year and adds current obligations/equity; `get_farm_plan_variance` falls back to `latestFarmPlan`; `get_farm_plan_status` reports the current plan and alert count. | `source-verified` |
| Plan vs actual planting | No tool compares the planned crop/acres with the planted stand; the only divergence readout is `cropPlanLedgerVariance` (mis-attributed). History/rotation is never derived from plans. | `source-verified` |

## Results of the specific checks

- Does the public `record_crop_plan` forward `amend`? **No.**
- Do `supersedes` and variance update? `supersedes`/`revision` update
  automatically on re-record (except the id-collision and self-supersede
  defects); the budget readout is transparent and assumption-only; the
  ledger-variance readout is not trustworthy (R-08).
- Does actual planting/history diverge transparently from the plan? **No** — no
  comparison surface exists; planting never reads the plan and history is
  harvest-driven only.

## Gate assessment

- **Exposed / Reachable:** yes for both plan tools (one registry entry each).
- **Executed:** yes, with the `CROPPLAN` id collision wedging repeated
  amendments and the year-blind latest-plan read.
- **Observable:** plan budget is clear; `amend` semantics and ledger variance
  are not.
- **Settled / durable:** plans live on `extendedSystems` and are invariant
  checked; nothing in settlement consumes them.

**Stage verdict:** partially functional (source-verified). No runtime claim.


---

**Post-remediation status (2026-12-31):** findings in this stage were implemented and verified; see the Implementation status section of [findings-and-fixes.md](findings-and-fixes.md). The audit trace above is preserved as the pre-remediation snapshot.
