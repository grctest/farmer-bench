# Stage 3: Night failure and notices

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe re-run).

Persona: seed `'3'`, ruleset `standard`, opening `standard`, horizon 365 days / 1,460 ticks. Runtime behavior not re-probed.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | Night failure is an engine system, not a separate tool; its notices are surfaced by `get_infrastructure_status` and observation. |
| Reachable | PASS | `advanceInfrastructureNight` is called from `runNightAutomations` (`automation.ts:556`) inside the scheduler Night path (`scheduler/index.ts:2309`); requires a non-empty seed, which the run supplies. |
| Executed | PASS | For each un-inspected asset on/after its due day, rolls `uniform(seed,'machinery',day,'infrastructure-night:<year>:<id>',0)` against the published risk and, on failure, stamps failure and applies the 15-point loss. |
| Effective | PASS | Failure changes persisted `failed`, `failedYearIndex`, `failedDay`, `conditionPct` and the derived service derates — not only a notice. |
| Observable and recoverable | PASS | Emits `INFRASTRUCTURE_FAILED`, `INFRASTRUCTURE_INSPECTION_DUE` and kind-specific `INFRASTRUCTURE_FAILED_FIELD_ENTRANCE`, each with ids and `enablingTool`. |
| Settled and durable | PASS | Service derates and notice stamps persisted; invariants validate dates; once-per-year stamps suppress repeat notices. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run executed. |

## Complete trace

- **Public tool / action / schema.** No public mutation tool; the Night pass is internal. Disclosed through `get_infrastructure_status` (`registry/infrastructure.ts:418-470`) and observation notices.
- **Registration & availability predicate.** `runNightAutomations` (`automation.ts:547-584`) calls `advanceInfrastructureNight(state, clock, seed)` first, then drainage/waste/automation passes; it is invoked by the scheduler Night system (`scheduler/index.ts:2309`).
- **Handler / engine mutation.** `advanceInfrastructureNight` (`infrastructure-assets.ts:3167-3324`): skips already-failed assets (3182), assets inspected this year (3183) and assets before due day (3184); `overdueDays = infrastructureOverdueDays(...)` (3185); `risk = min(0.9, ((100-conditionPct)/100)*0.2 + overdueDays*0.002)` (3186-3189); `draw = uniform(seed,'machinery',clock.day,'infrastructure-night:<yearIndex>:<id>',0)` (3190-3196); on `draw < risk` stamps `failed:true`, `failedYearIndex`, `failedDay` and `conditionPct: max(0, conditionPct − 15)` (3197-3205).
- **Notices.** Due candidates are un-inspected, on/after due day and lacking `lastDueNoticeYearIndex` (3208-3214); they are stamped `lastDueNoticeYearIndex` (3215-3220). Failure-notice candidates are failed assets lacking `lastFailureNoticeYearIndex` (3224-3237). Emitted notices use codes `INFRASTRUCTURE_FAILED` / `INFRASTRUCTURE_INSPECTION_DUE` (3291-3295) with `failedAssetIds:[id]` and `enablingTool: repair_infrastructure_asset` / `inspect_infrastructure_asset` (3296-3302), plus a kind-specific `infrastructureFailureCode(kind)` notice (3303-3317) — for `field_entrance` that is `INFRASTRUCTURE_FAILED_FIELD_ENTRANCE` (`infrastructure-service.ts:274-278`).
- **Persistence / downstream.** Newly failed drainage assets (field_entrance is in `DRAINAGE_ASSET_KINDS`, `infrastructure-service.ts:164-169`) feed `applyStorageNightTail` runoff stamps (`infrastructure-assets.ts:3244-3252,3333-3346`) and `applyPumpDependentOrderExposure` (3320-3323); service derates re-derived (3260-3271).
- **Observation/alert.** Notices carry `enablingTool`; `noticeEnablingTool` prefers the notice's explicit tool (`observe-alerts.ts:4567-4581`), the code map includes `INFRASTRUCTURE_FAILED` (`observe-alerts.ts:4446`), and `observe-views.ts:5185-5197` projects notices with `enablingTool` so the actionable-first slice keeps them.
- **Ledger/NAV settlement.** No cash posts on Night failure; the single condition write-down flows to `infrastructureAssetNavValueCents` (`scoring-nav-helpers.ts:27-40`).
- **Exact source symbols.** `advanceInfrastructureNight` (`infrastructure-assets.ts:3167`); `runNightAutomations` (`automation.ts:547`); `infrastructureFailureCode` (`infrastructure-service.ts:274`); `lastDueNoticeYearIndex` / `lastFailureNoticeYearIndex` (`InfrastructureAssetState`, `infrastructure-assets.ts:211-213`).

## Entity-specific checks

- Night risk is exactly `min(0.9, ((100−condition)/100)×0.2 + overdueDays×0.002)` — PASS (3186-3189).
- Applies the 15-point loss to a newly Night-failed asset — PASS (3203).
- Emits both `INFRASTRUCTURE_FAILED` and `INFRASTRUCTURE_INSPECTION_DUE` notices; a silent failure or notice-only failure is not present — PASS (3291-3317). A `field_entrance` failure also gets `INFRASTRUCTURE_FAILED_FIELD_ENTRANCE` with its id and repair enabling tool.
- Once-per-year stamps prevent a failed asset from burying the notice stream nightly and are cleared by repair via `withoutNoticeStamps` (`infrastructure-assets.ts:295-309`, used in `repairInfrastructureAsset:1016`) — PASS.

## Findings

No stage-specific finding. Open items are in [findings-and-fixes.md](findings-and-fixes.md).

## Resolved since prior audit

- `lastDueNoticeYearIndex` suppresses repeat due notices — verified at `infrastructure-assets.ts:3213,3218` (source-verified).

Back to the [pack index](README.md).
