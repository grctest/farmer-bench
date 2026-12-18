# Stage 5 — Economic threshold and treatment

**Verdict: partially functional.** Evidence: **source-verified**.
Findings: FH-05 (Low), FH-06 (Medium).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| E | `spray_field` order 15, `field_work`, phase `M/A/E`, generated schema | source-verified |
| R | No hidden prerequisite; scouting gate refuses spray without a fresh read (`field-work-resistance.ts#sprayThresholdBlock`) | source-verified |
| X | `spray_field` handler → `createSprayWorkOrder` → scheduler → `applySprayWorkOrder`/`applyFieldOperationCompletion` | source-verified |
| F | Completed fungicide priced at `treatmentProfileForGuild('disease').treatmentCostCentsPerAcre = 2400` via `weedCompletionCharges` | source-verified |
| O | `LABEL_RATE_EXCEEDED`, `DUPLICATE_SPRAY`, `SCOUT_REQUIRED`, `PRECONDITION_FAILED`, `WORK_WINDOW_CLOSED` with enabling tools | source-verified |
| S | Ledger pair posted once per completed order; `withWeedOrderTags` dedupes | source-verified |

## Complete trace

- **Public tool/action and schema:** `spray_field` (`field-work.ts:367-465`)
  admits `field_id`/`fieldId`, `product_id`/`productId`, `rate_l_ac`,
  `rateLPerAcre`, aliases normalized by `normalizeToolArgKeys`
  (`registry-types.ts#TOOL_ARG_ALIASES`); `strict`/`strictLabelMode` for strict
  label mode; `dry_run` is *not* admitted for field_work (DRY_RUN_DOMAINS list).
- **Registration/availability:** registered once at order 15; `phase: 'M/A/E'`;
  `availableToolsForState` applies no enterprise prerequisite, so a correct
  agent with a stand, inventory product and cash can reach it.
- **Handler sequence** (`field-work.ts:382-463`):
  1. `closedWindowBlock(...,'spray')` → `WORK_WINDOW_CLOSED` with `manage_work_windows`;
  2. `sprayDriftDecision({risk: driftComplaintRisk(...), tolerance: 0.25 via community.ts})` → `PRECONDITION_FAILED` with `get_drift_risk`;
  3. `sprayThresholdBlock(state, fieldId, productId)` → `SCOUT_REQUIRED`/threshold refusal with `scout_field`;
  4. `labelRateExceeded(rate, label.maxRateLPerAcre)` → `LABEL_RATE_EXCEEDED`;
  5. `duplicateSprayForField(..., 7 days)` → `DUPLICATE_SPRAY`;
  6. `createSprayWorkOrder` (label PHI/REI/plant-back/buffer, machine/operator,
     stage tag from stand, changeover) → `OK` or `QUEUED` (+ `activate_work_order`).
- **Engine mutation:** `agronomy.ts#weedCompletionCharges:776-842` resolves the
  controlled guild with `treatmentProfileForGuild` and charges
  `pestTreatmentChargeCents(profile, acres)` = `round(2400 × acres)` for FHB.
  `settleAgronomyCharges` posts the ledger pairs; `withWeedOrderTags` stamps a
  once-key. The completed spray also sets `sprayControlRecently` (21 ticks) and
  the head-stage tag used by `fungicideSprayedAtHead`.
- **Scheduler/Night caller:** `runScheduler` binds/activates orders; completion
  settles in the agronomy slot before finance/scoring (`tick.ts#CANONICAL_SYSTEM_ORDER`).
- **Persisted state/invariants:** work order `status`, `effectData.kind:'spray_field'`,
  `growthStageAtApplication`, `lastProgressTick`; `assertFieldChemicalState`
  checks resistance 0..1 (`state/invariants.ts:714-717`).
- **Observation/alert:** `get_spray_stop_status`, work-order alerts naming
  `activate_work_order`, and `cropSprayWindowAlert` (barley only) with a
  deadline day.
- **Ledger/NAV settlement:** debit `crop_protection`, credit `cash`; FHB spray
  cost is never taken from caller input. `pestTreatmentDecision` accepts
  optional `treatmentCostCentsPerAcre`/`efficacy` overrides (`pests.ts:1069-1070`)
  but **no production caller supplies them** (FH-05, latent surface).

## Threshold math (source-verified)

`economicThresholdPressure = clamp(cost / (cropValue × maxLoss × efficacy), 0, 1)`
(`pests.ts:1124-1161`), called live by `pestTreatmentDecision:1098` and by
`wildlife.ts:328` for the vertebrate pressure floor. For FHB,
`cost=2400`, `maxLoss=0.3`, `efficacy=0.6`.

## Gaps

- **FH-05 (Low):** the optional cost/efficacy override parameters on
  `pestTreatmentDecision` are a caller-forged-economics surface even though
  today's advisory callers do not use them. Fix: remove the overrides or move
  them to an explicitly named research helper.
- **FH-06 (Medium):** `createSprayWorkOrder` performs no cash preflight; the
  2,400¢/acre charge posts at completion and can drive `cashCents` negative into
  the operating line. This is recoverable but not the specific, non-destructive
  "insufficient cash for treatment" refusal the prompt asks for.
