# Stage 3: Night failure and notices

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | no separate public tool; Night system is reachable through the fixed tick order |
| Reachable | PASS | `runScheduler` calls `runNightAutomations` only when `completedClock.phase === 'night'`; seed threaded from tick context |
| Executed | PASS | `runNightAutomations` calls `advanceInfrastructureNight(state, clock, seed)` first |
| Effective | PASS | published Night risk formula, seeded draw, 15-point loss, `failed` stamp, service derates and runoff stamp |
| Observable and recoverable | PASS | `INFRASTRUCTURE_FAILED`, kind-specific `INFRASTRUCTURE_FAILED_CULVERT`, `INFRASTRUCTURE_INSPECTION_DUE` notices with `failedAssetIds` and `enablingTool` |
| Settled and durable | PASS | stamps persist; notices suppressed once per asset per year and cleared on repair |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed |

## Complete trace

- **Public tool / action and exact schema.** There is no agent-facing "run Night failure" action; the loop is a Night system. Its only inputs are persisted state, `SimClock` and `seed`.
- **Registration and availability predicate.** `advanceInfrastructureNight` is imported by `automation.ts` and invoked at `automation.ts:556`; `runNightAutomations` is invoked by `scheduler/index.ts#runScheduler` at `scheduler/index.ts:2307-2313` only for `completedClock.phase === 'night'`, with `context.seed`. `runScheduler` is the `scheduler` slot of `tick.ts#CANONICAL_SYSTEM_ORDER` (clock → climate → events → scheduler → ... → finance → scoring → observation).
- **Handler.** `advanceInfrastructureNight` (`infrastructure-assets.ts#advanceInfrastructureNight`) iterates assets that are not failed, were not inspected this year, and are at or past `dueDay`; draws `uniform(seed, 'machinery', clock.day, 'infrastructure-night:<year>:<id>', 0)`; a draw below risk fails the asset.
- **Engine mutation.** `risk = min(0.9, ((100−conditionPct)/100)×0.2 + overdueDays×0.002)`; failure sets `failed`, `failedYearIndex`, `failedDay` and `conditionPct = max(0, conditionPct − 15)`. `lastDueNoticeYearIndex` / `lastFailureNoticeYearIndex` suppress repeat notices; `withoutNoticeStamps` clears them on repair. Newly failed drainage assets (culvert is in `DRAINAGE_ASSET_KINDS`) with a `fieldId` are passed to `applyStorageNightTail` → `stampDrainageRunoff`.
- **Scheduler/Night caller.** Detailed above; `applyPumpDependentOrderExposure` and `applyStorageNightTail` run after the failure pass in the same Night call.
- **Persisted state and invariants.** Asset stamps and bounded `runoffStamps` (≤`MAX_DRAINAGE_RUNOFF_STAMPS` = 60) persist; `assertInfrastructureState` validates them at night close.
- **Observation/alert.** Notices: `INFRASTRUCTURE_INSPECTION_DUE` (enabling `inspect_infrastructure_asset`) and `INFRASTRUCTURE_FAILED` + `infrastructureFailureCode('culvert') = INFRASTRUCTURE_FAILED_CULVERT`, each with `failedAssetIds: [id]` and `enablingTool: 'repair_infrastructure_asset'`; messages name kind, id and tool. `observe-views.ts#noticeEnablingTool` honours `notice.enablingTool` and maps the codes to the same repair tool.
- **Ledger/NAV settlement.** No cash posts on a Night failure; condition loss and `failed` reduce `infrastructureAssetNavValueCents` once.
- **Exact symbols.** `advanceInfrastructureNight`, `runNightAutomations`, `runScheduler`, `CANONICAL_SYSTEM_ORDER`, `infrastructureFailureCode`, `DRAINAGE_ASSET_KINDS`, `stampDrainageRunoff`, `applyPumpDependentOrderExposure`.

## Entity-specific checks

- Night risk `min(0.9, ((100−condition)/100)×0.2 + overdueDays×0.002)`: `infrastructure-assets.ts:3186-3189`. **source-verified**
- Seeded stream key `infrastructure-night:<yearIndex>:<assetId>` in `machinery`: `infrastructure-assets.ts:3190-3196`. **source-verified**
- Both `INFRASTRUCTURE_FAILED` and `INFRASTRUCTURE_INSPECTION_DUE` are emitted with state changes (failure stamp and notice stamp respectively); a notice is never emitted without a corresponding stamp. **source-verified**
- `lastDueNoticeYearIndex` and `lastFailureNoticeYearIndex` suppress repeats; `withoutNoticeStamps` clears both on repair so a later same-year failure notifies again. **source-verified**
- `events.ts` storm damage can also set `failed` via `failedAssetStamp`; the next `advanceInfrastructureNight` pass emits the failure notice because `lastFailureNoticeYearIndex` is unset. **source-verified**

## Findings

- No stage-specific finding. See pack-wide [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
