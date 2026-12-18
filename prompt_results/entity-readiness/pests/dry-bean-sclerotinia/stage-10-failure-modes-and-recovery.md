# Stage 10 — Failure modes and recovery

Verdict: **partially functional** (one Medium gap, DBS-08; source-verified; no runtime probe).

Persona: seed `1`, `realism_v1`, canonical opening, 365-day horizon.

## Gate matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | all rejection codes are registered in `tool-codes.ts` and returned by handlers |
| Reachable | pass | each failure is triggerable by a plausible agent call |
| Executed | partial | handlers return the **original** state on rejection (no partial mutation), but spray booking has no insufficient-cash rejection (DBS-08) |
| Effective | pass | no lot, cash, ledger or inventory is minted on refusal |
| Observable / recoverable | pass | specific code, reason and `enablingTool` accompany each refusal |
| Settled / durable | pass | successful retries post once via once-keys/dedupe tags |
| Repeatable / economical | pass (static) | guard paths fail safely; replay is idempotent |

## Evidence matrix — required failure modes

| Failure mode | Rejection (code / reason) | Source symbol | Evidence class |
|---|---|---|---|
| Out-of-stage pest / no susceptible guild | advisory `stageSusceptible: false` zeroes preventable loss; spray growth-stage tag must match stand | `pests.ts#pestTreatmentDecision:1092`, `registry-work-orders.ts#createSprayWorkOrder:1999–2019` | source-verified |
| Insufficient cash for treatment | beneficial release: `INSUFFICIENT_FUNDS` (no ledger write); **spray: no booking-time rejection** — 3,200¢/acre posts at Night and can drive cash negative, recovered by the finance/lending tail (`postUncoveredObligation`, `interestAccrualNight`, `covenantsNight`) | `beneficials.ts:172–174`; `agronomy.ts#weedCompletionCharges:776–841`, `#settleAgronomyCharges:2213–2237`; DBS-08 | source-verified |
| Blocked label / PHI window | `LABEL_VIOLATION` with `blocks` (`PHI`, `REI`, `PLANT_BACK`, `BUFFER`, `CROP_UNLABELED`) | `work-order-label-checks.ts#BLOCKING_LABEL_REASONS`, `registry-work-orders.ts:2204–2252` | source-verified |
| Weather-washed spray | `WORK_WINDOW_CLOSED` / `PRECONDITION_FAILED` with drift risk and `get_drift_risk`/`manage_work_windows` enabling tool | `field-work.ts:385–415` | source-verified |
| Untreated outbreak | no minted lot; quality/loss settled at harvest via `diseaseFactor` and grade | `crop-completion-harvest.ts#sclerotiniaHarvestSettlement` | source-verified |
| Caller-forged efficacy / cost | no production caller supplies the optional overrides; catalog/profile derive cost and efficacy | `pests.ts#pestTreatmentDecision` caller graph; `agronomy.ts#weedCompletionCharges` | source-verified (latent override — DBS-06) |
| Duplicate treatment | `DUPLICATE_SPRAY` within 7 days (`DUPLICATE_SPRAY_WINDOW_DAYS = 7`) | `field-work.ts:440–460`, `application-constraints.ts:1138–1140`, `duplicateSprayForField` | source-verified |
| Over-rate spray | `LABEL_RATE_EXCEEDED` | `field-work.ts:423–439`, `application-constraints.ts:1136` | source-verified |
| Insufficient inventory | `QUEUED` with `INSUFFICIENT_INVENTORY` and `enablingTool: order_input` | `registry-work-orders.ts:2152–2179` | source-verified |
| Unclean sprayer changeover | `UNCLEANED_CHANGEOVER` (or accepted `uncleanOverride`) | `registry-work-orders.ts:2021–2035` | source-verified |

## Complete trace

- **Public tool / action & schema:** `spray_field`, `release_beneficials`,
  `activate_work_order`, `resume_work_order`, `scout_field`, `get_spray_stop_status`,
  `manage_work_windows`. Each declared argument is either honoured, echoed in
  `ignoredArgs`, or rejected (`tool-domains.md#Ignored argument policy`).
- **Registration & availability:** codes normalized by
  `tool-codes.ts#classifyToolError`/`canonicalToolCode`; domain rejections stay
  `rejected` rather than `HARNESS_ERROR` (`DOMAIN_REJECTION_CODES`).
- **Handler:** every early return in `createSprayWorkOrder` and `spray_field`
  returns `{ state, code, data }` with the unchanged `state` reference.
- **Engine mutation:** none on rejection; on success, inventory reservation, work
  order creation and eventual ledger posting are once-keyed by order id/tag.
- **Scheduler / Night caller:** paused/overdue orders auto-cancel at published caps
  (`scheduler/carry-over.ts`), resume re-validates gates; no silent orphan charge.
- **Persisted state / invariants:** refused calls leave no partial seam;
  `assertStateInvariants` and `assertSummaryInvariants` run every tick (`tick.ts`).
- **Observation / alert:** each refusal carries a reason and enabling tool;
  `workWindowAlerts`, `pestObservationAlerts`, resistance alerts surface prerequisites.
- **Ledger / NAV:** no cash/ledger/inventory/lot mint on any refusal path.
- **Exact symbols:** `tools/registry/field-work.ts#spray_field` handler;
  `tools/registry-work-orders.ts#createSprayWorkOrder`;
  `tools/work-order-label-checks.ts#applySprayLabelChecks`,
  `#BLOCKING_LABEL_REASONS`; `engine/application-constraints.ts#DUPLICATE_SPRAY`,
  `#LABEL_RATE_EXCEEDED`, `#resistanceFactorAfterSpray`.

## Findings referenced

- **DBS-08 (Medium)** — insufficient-cash spray treatment is not a specific,
  non-destructive booking rejection; it settles as Night debt. Exact fix and
  regressions in `findings-and-fixes.md`.
- DBS-06 (caller-supplied override surface) is latent and is not observed in any
  rejection/acceptance path.
