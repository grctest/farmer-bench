# Stage 4 — Control decision and economics

Verdict: **fully functional**. Evidence class: **source-verified**. No runtime
probe.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed (E) | pass | `start_work_order`, `activate_work_order`, `spray_field`, `scout_field` each single-registered; provider schemas admit `operation`, `tool`, `implement_id` (verified from exported schema). |
| Reachable (R) | pass | phase `M/A/E`; resources bound at activation; no hidden caller-forged economics. |
| Executed (X) | pass | Work-order completion reconciles tool from persisted bindings; charge posted once. |
| Effective (F) | pass | `weedToolDecision` efficacy and `mechanicalSeedbankAfter` change seedbank; cost posted from published economics. |
| Observable/recoverable (O) | pass | Scouting publishes cost-ordered ladder with `weedLadderSource`; rejection codes specific. |
| Settled/durable (S) | pass | `weedChargeOrderTag` dedupe; `withWeedOrderTags` tags new postings. |
| Repeatable/economical (P) | not verifiable | see stage 8. |

## Evidence matrix

| Claim | Exact symbol / path | Evidence class |
|---|---|---|
| Stage-appropriate tool decision | `engine/application-constraints.ts#weedToolDecision` L912–967 | source-verified |
| Published economics 800/1400/2800c and 0.4/0.6/0.1 h | `application-constraints.ts#WEED_TOOL_ECONOMICS` L1600–1610 | source-verified |
| Cost derived from catalog row first, constants fallback | `#weedEconomicsFromCatalogRow` L1663–1681; `#weedToolEconomics` L1684–1693 | source-verified |
| Charge helper | `#weedPassChargeCents` L1696–1707 | source-verified |
| Cost-ordered ladder advertised | `#weedLadderCostOrdering` L1710–1718; `tools/registry/field-work.ts#scout_field` L996–1009 | source-verified |
| Tool resolved from fleet, not caller label | `#weedToolForOrder` L994–1019; `tools/registry-work-orders.ts#resolveOperationSeams` L736–789 | source-verified |
| Completion mutation | `engine/crop-operations.ts#applyFieldOperationCompletion` L1672–1831; `application-constraints.ts#mechanicalSeedbankAfter` L1072–1084 | source-verified |
| Charge settlement + dedupe | `engine/agronomy.ts#weedCompletionCharges` L776–842, `#weedChargeOrderTag` L740, `#withWeedOrderTags` L754–769, `engine/agronomy-charges.ts#settleAgronomyCharges` L26–108 | source-verified |
| Resistance decision production | `application-constraints.ts#resistanceFactorAfterSpray` L1785–1806; `agronomy.ts#fieldMoaResistance` L669/L720; `spatial-nutrients-spray-health.ts` L860 | source-verified |

## Complete trace

- **Public tool/action + schema:** `start_work_order` (`scheduler`, action
  `start`, phase `M/A/E`, `schemaWithExtraArgs('start_work_order', 'scheduler',
  …)`) with `operation`, `tool`/`implement_id`/`implementId`, `field_id`,
  `acres`, `machine_id`, `operator_id`, `required_attachment_id`;
  `activate_work_order` (order 12) to bind resources; `spray_field`
  (field_work, order 15) for herbicide control; `scout_field` (order 17.5,
  phase `'*'`) to disclose the ladder. Exported schema keys for
  `start_work_order` were confirmed to include `operation` and `tool` by a
  read-only registry import (source-verified data inspection, not a runtime
  probe).
- **Registration/availability predicate:** single names confirmed by source
  search; none in `PLACEHOLDER_TOOL_NAMES`; phase `M/A/E` admits them in
  morning/afternoon/evening via `availableToolsForState` (registry L1054).
  `start_work_order` defaults unknown `operation` to `'till'`; `'weed'` is in
  `engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` L76.
- **Handler:** `createOperationWorkOrder` validates field, operation whitelist,
  resolves weed implement seams, creates one proposal; `activate_work_order`
  binds machine+operator and applies the weed gate
  (`tools/registry-work-order-activation.ts` L829–919).
- **Engine mutation:** on completion, `applyFieldOperationCompletion` derives
  `tool = weedToolForOrder`, `stage = weedStageFromSeedbank(field.weedSeedbank)`,
  `decision = weedToolDecision`, `timing = weedPassTimingOutcome`, resistance
  stamp; writes `weedSeedbank: mechanicalSeedbankAfter(...)` and notices
  (accepted L1814–1830, rejected L1795–1813).
- **Scheduler/Night caller:** `engine/agronomy.ts#createAgronomySystem` L2213–
  2237 calls `weedCompletionCharges`, posts through `settleAgronomyCharges`,
  tags new postings with `weed-pass-order:<id>`, and decrements
  `state.finance.cashCents` by the total charge.
- **Persisted state/invariants:** work order status/acres/attachment, ledger
  posting with `orderIds` tag, `field.weedSeedbank` 0..1 (stage 1).
- **Observation/alert:** scouting returns `weedLadder` cost-ordered with
  `costCentsPerAcre`, `labourHoursPerAcre`, `chemical`, `weedLadderSource`, and
  the note that scouting charges no weed tool cost; `weedRisk` discloses stage.
- **Ledger/NAV settlement:** one `crop_protection`/`cash` posting per distinct
  completed weed order; dedupe key `weedChargeOrderTag`; `pestTreatmentChargeCents`
  handles chemical weed passes when a weed profile resolves
  (`agronomy.ts#weedCompletionCharges` L822–826).
- **Exact source symbol:** `application-constraints.ts#weedToolDecision`,
  `#WEED_TOOL_ECONOMICS`, `#weedPassChargeCents`,
  `engine/crop-operations.ts#applyFieldOperationCompletion`,
  `engine/agronomy.ts#weedCompletionCharges`.
