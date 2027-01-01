# Stage 4 — Mechanical control

**Scope:** `start_work_order operation=weed tool=weeder|hoe` plus activation;
verify attachment selection, weed-stage/crop eligibility, partial efficacy,
failed-pass seed spread, labour/fuel/wear charges, and duplicate completion
billing.

**Stage result (static):** the full mechanical loop is wired. Not runtime-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| Exposed — `start_work_order` | `scheduler`, order 11, phase `M/A/E`; args include `operation`, `tool`, `machineId`/`implementId`, `operatorId`; `operation` must be in `WORK_ORDER_OPERATIONS` (includes `weed`) | `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`; `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` | source-verified |
| Exposed — tool binding | `resolveOperationSeams` resolves `tool` to an owned machine/implement: accepts `hoe`/`row_hoe`, `weeder`/`mechanical_weeder`, or an owned machine/equipment id; unknown -> `VALIDATION_ERROR` with `ownedImplements` + `enablingTool: get_machinery_status` | `src/farmbench/tools/registry-work-orders.ts#resolveOperationSeams` | source-verified |
| Reachable | opening fleet has no weeder/hoe (F-41-5); catalog sells `mechanical_weeder` (900,000c) and `row_hoe` (400,000c), 0-day lead time; `machineCapabilityVerdict` needs a weed-capable implement | `src/farmbench/catalog/data/equipment.json`; `registry-work-orders.ts`; `machine-capability.ts` | source-verified |
| Executed — activation gates | `HOE_NON_ROW_CROP`, `ROW_SPACING_MISMATCH` (<0.3 m), `CANOPY_CLOSED` (late canopy), `WEED_PRESSURE_BELOW_THRESHOLD` (seedbank < 0.1), `WEED_TOO_LARGE_FOR_MECHANICAL` (stage `large`) | `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`; `application-constraints.ts#weedStageFromSeedbank`, `#MIN_WEED_SEEDBANK_FOR_PASS = 0.1` | source-verified |
| Engine mutation — stage gate | completion re-evaluates `weedToolDecision({tool, stage, cropId})` | `src/farmbench/engine/application-constraints.ts#weedToolDecision` | source-verified |
| Efficacy | allowed pass: `mechanicalSeedbankAfter(seedbank, decision.efficacy * timing.efficacyFactor * (1 − stamp.factor*0.5), false)`; `weeder` on small = 1.0, `weeder` on medium = 0.55, `hoe` on medium row crop = 1.0; `mechanicalSeedbankAfter` multiplies by `1 − 0.5*efficacy` | `src/farmbench/engine/crop-operations.ts` weed completion; `application-constraints.ts#mechanicalSeedbankAfter`; `#weedPassTimingOutcome` | source-verified |
| Failed-pass seed spread | disallowed pass: `mechanicalSeedbankAfter(seedbank, 0, true)` = `seedbank*1.05 + 0.02` and adds `sprayDamage` (0.08, hoe on broadcast 0.15); emits `WEED_TOOL_REJECTED` notice | `crop-operations.ts` weed completion | source-verified |
| Timing / injury | `weedPassTimingOutcome`: late canopy 0.75/0.6 efficacy, low operator skill 0.85, tight rows, `injuryPct <= 0.15`; injury bumps `sprayDamage` and emits `WEED_PASS_INJURY` | `application-constraints.ts#weedPassTimingOutcome`; `crop-operations.ts` | source-verified |
| Mechanical resistance | `weedResistanceForOrder` stamps `field.weedResistance` (same-mode streak, cross-field carrier from an uncleaned shared machine, cleanout check); factor scales next efficacy | `crop-operations.ts#weedResistanceForOrder`; `application-constraints.ts#resistanceStampAfterPass`, `#crossFieldResistanceUplift` | source-verified |
| Charges — weed ladder | `weedPassChargeCents(tool, acres)` from `WEED_TOOL_ECONOMICS`: weeder 800, hoe 1,400, herbicide 2,800 c/ac; labour 0.4/0.6/0.1 h/ac | `src/farmbench/engine/application-constraints.ts#WEED_TOOL_ECONOMICS`, `#weedPassChargeCents`, `#weedToolEconomics` | source-verified |
| Charges — fuel/wear | scheduler posts fuel burn + wear per order (`postWorkOrderCosts`); on-board-tank machines post wear only | `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` | source-verified |
| Charges — posting | Night `weedCompletionCharges` prices every completed, untagged order; `settleAgronomyCharges` posts one balanced entry (debit `crop_protection`, credit `cash`); `withWeedOrderTags` writes `weed-pass-order:<id>` tags | `src/farmbench/engine/agronomy.ts#weedCompletionCharges`, `weedChargeOrderTag`, `ledgerRecordsWeedOrder`, `withWeedOrderTags`; `agronomy-charges.ts#settleAgronomyCharges`; `ledger.ts#postLedgerEntry` | source-verified |
| Duplicate completion billing | `ledgerRecordsWeedOrder` skips any order already tagged; the tag is written in the same Night settlement pass | `agronomy.ts` | source-verified |
| Scheduler/Night caller | order completion runs through `applyFieldOperationCompletion`; charges post at the next agronomy Night tick | `scheduler/index.ts`; `agronomy.ts` | source-verified |
| Persisted state | `field.weedSeedbank`, `field.sprayDamage`, `field.weedResistance`; order status/lastProgressTick | `crop-operations.ts`; `field-state.ts` | source-verified |
| Invariants | `assertFieldChemicalState` bounds seedbank and the weed-resistance stamp (factor 0..1, mode weeder/hoe, non-negative safe-integer streak) | `invariants.ts#assertFieldChemicalState` | source-verified |
| Observation/alert | `weedRisk` + `weed:*` alerts; `WEED_TOOL_REJECTED`, `WEED_PASS_INJURY`, `WEED_RESISTANCE_STAMPED` notices; `weedRisk` alerts name `scout_field` | `observe-alerts.ts`; `crop-operations.ts` | source-verified |
| Ledger/NAV | charge enters cash and `crop_protection` expense; effect on yield via `soilMemoryYieldFactor` | `agronomy.ts`; `yield.ts#soilMemoryYieldFactor` | source-verified |

## Trace notes

- **Attachment selection is state-derived.** A caller string can only select
  an owned machine/implement; `weedToolForOrder` then resolves the implement
  from the fleet binding, never from the caller label.
- **Order lifecycle.** `start_work_order` creates a proposed order; the agent
  must call `activate_work_order` to bind a machine and operator. Activation
  runs the eligibility gates; completion re-checks the stage gate so a pass
  that became illegal while queued fails safely and spreads seed.
- **Billing is once per order.** Charges are keyed by `weed-pass-order:<id>`
  ledger tags written in the same Night settlement, so a re-run of the Night
  pass cannot double-post.

## Gaps

- F-41-1: the mechanical-resistance factor is not published before the next pass.
- F-41-5: no mechanical implement in the opening fleet.

---

## Post-remediation note (2026-12-31)

F-41-1 and F-41-5 are implemented (2026-12-31): the persisted stamp is published before the next pass and `start_work_order` documents the implement prerequisite.
