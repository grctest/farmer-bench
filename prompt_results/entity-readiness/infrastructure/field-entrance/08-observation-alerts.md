# Stage 8: Observation and alerts

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe re-run).

Persona: seed `'3'`, ruleset `standard`, opening `standard`, horizon 365 days / 1,460 ticks. Runtime behavior not re-probed.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `get_infrastructure_status` is phase `'*'` and provider-visible; observation carries `infrastructure` asset-watch rows. |
| Reachable | PASS | Readable in every phase; no domain prerequisite. |
| Executed | PASS | `buildObservation` projects notices with `notice.enablingTool` honoured; `projectAssetWatch` derives rows from persisted assets/work orders. |
| Effective | PARTIAL | Status tool fully discloses due day/overdue/failed/next tool; the observation asset-watch row omits numeric due day and overdue days. |
| Observable and recoverable | PASS | Status `enablingTool`, Night due/failure notices, pause alerts, and asset-watch `enablingTool` all name an actionable next tool. |
| Settled and durable | PASS | Read-only projections; no mutation. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run executed. |

## Complete trace

- **Public tool / action / schema.** `get_infrastructure_status` (`registry/infrastructure.ts:418-470`, read-only event phase `'*'`) returns every persisted field plus `overdueDays`, `daysUntilDue`, `enablingTool`, `serviceFactor`, `serviceAvailable`, `blockingCode`/`failedAssetIds`/`failedKinds`/`scope`. `get_structure_status` (`:475+`) covers structures.
- **Registration & availability predicate.** Phase `'*'`, no `available`/`prerequisite`; `providerVisibleTools` admits it.
- **Handler / engine mutation.** Read-only; `buildObservation` (`observe.ts`) merges notices and `observe-views.ts#projectAssetWatch` builds `AssetWatchView` rows.
- **Observation projection.** `projectAssetWatch` (`observe-views.ts:2588-2613`) emits per-infrastructure row `{assetId, kind, condition, serviceState, enablingTool, affects, pausedWorkOrderIds}`; `serviceState` uses `asset.failed || factor <= 0 → blocked`, `factor < 1 → degraded`, else `ok`; `enablingTool` is `repair_infrastructure_asset` when failed/overdue/degraded, else a status tool (`:2603-2610`). Final row shape at `:2666-2695` has no `dueDay`, `overdueDays`, `failed`, `repairCostCents` or `serviceFactor` fields. Rows capped by `MAX_ASSET_WATCH_ROWS`, paused ids by `MAX_ASSET_WATCH_PAUSED_ORDERS`.
- **Notices/alerts.** `advanceInfrastructureNight` emits `INFRASTRUCTURE_INSPECTION_DUE` (`enablingTool: inspect_infrastructure_asset`) and `INFRASTRUCTURE_FAILED` plus kind-specific codes with ids and repair tool (`infrastructure-assets.ts:3281-3318`). `noticeEnablingTool` (`observe-alerts.ts:4567-4581`) prefers `notice.enablingTool`, falls back to the code map (`INFRASTRUCTURE_FAILED → repair_infrastructure_asset`, `:4446`). `observe-views.ts:5185-5197` projects notices with `enablingTool` into the actionable-first, capped slice.
- **Scheduler/Night caller.** Observation is a reporting pass in `CANONICAL_SYSTEM_ORDER` (`tick.ts:26`, reserved reporting slot); no mutation.
- **Persisted state & invariants.** Read-only from persisted state.
- **Ledger/NAV settlement.** None.
- **Exact source symbols.** `get_infrastructure_status` (`registry/infrastructure.ts:418`); `buildObservation` (`observe.ts`); `projectAssetWatch` (`observe-views.ts:2588,2666`); `noticeEnablingTool` (`observe-alerts.ts:4567`); `NOTICE_ENABLE` map (`observe-alerts.ts:4446-4448`).

## Entity-specific checks

- `get_infrastructure_status` discloses condition, due day (spread record), overdue days, failed state and next enabling tool — PASS.
- Night inspection/failure alerts disclose state and next enabling tool — PASS.
- Observation asset watch discloses condition, service state and enabling tool but not numeric due day / overdue days — PARTIAL; tracked as [FE-STATUS-FIELD-PARITY](findings-and-fixes.md). An agent relying only on `buildObservation` sees "inspection due" via the enabling-tool hint and notices, but cannot see the 180-day countdown numerically without the status tool.
- `observe-views.ts` honours `notice.enablingTool` — PASS (`:5186,5195`).

## Findings

- [FE-STATUS-FIELD-PARITY](findings-and-fixes.md) — Low — observation asset rows carry fewer fields than `get_infrastructure_status` (due day / overdue days / failed not disclosed in the watch row).

## Resolved since prior audit

- `observe-views.ts` honours `notice.enablingTool` — verified at `observe-views.ts:5186,5195` (source-verified).
- Remaining caveat from the prompt notes: "the projection's `assets` rows carry fewer fields than `get_infrastructure_status`" — confirmed still present (source-verified).

Back to the [pack index](README.md).
