# Stage 8: Observation and alerts

**Stage verdict: Partially functional (source-verified).** `get_infrastructure_status`, the Night notices and `noticeEnablingTool` fully disclose a lane's condition, due day, overdue days, failed state and next tool; the observation asset-watch row is thinner and its lane `affects` omits drainage (LN-STATUS-FIELD-PARITY, LN-WATCH-AFFECT-DRAINAGE). No runtime probe was performed.

## Persona / frame

Seed `lane-audit-1`, ruleset `standard`, opening `standard`, horizon 365 days. A text-only agent reading only `observation.infrastructure` should still see the lane's due/overdue state and a discoverable next tool.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `get_infrastructure_status` phase `'*'`; `observation.infrastructure` asset-watch; enabled-tool registry names installed. |
| Reachable | PASS | No prerequisite; status callable in every phase. |
| Executed | PASS | Status projects every persisted asset; notices emitted on Night due/failure. |
| Effective | PARTIAL | Status tool complete; asset-watch omits `dueDay`/`overdueDays`/`daysUntilDue`/`serviceFactor`/`fieldId` and labels lane `affects` as only `field_access`. |
| Observable and recoverable | PASS | `enablingTool` on notices and status honored via `noticeEnablingTool`; codes map to registered tools. |
| Settled and durable | PASS | Notices carry stable ids and once-per-year stamps; watch is read-only. |
| Repeatable and economical | Not re-probed | No fixed-seed dispatcher run executed. |

## Complete trace

- **Public tool / action + schema.** `get_infrastructure_status` (registry/infrastructure.ts:415–471, phase `'*'`) is a read-only identity/filter tool. `get_drainage_status` (956–1044) publishes the drainage factor.
- **Registration / availability predicate.** Status tool has no phase/domain gate; asset watch is read-only and excluded from dry-run wrapping.
- **Handler / engine mutation.** Status maps each asset to `{...asset, overdueDays: infrastructureOverdueDays(...), daysUntilDue, enablingTool, serviceFactor, serviceAvailable, ...(field-scoped) blockingCode/failedAssetIds/failedKinds/scope}` (427–467). No mutation.
- **Scheduler / Night caller.** Night `advanceInfrastructureNight` emits notices with `code`/`failedAssetIds`/`enablingTool` (3281–3319); `observe-alerts.ts:4446` maps `INFRASTRUCTURE_FAILED → repair_infrastructure_asset`, and `noticeEnablingTool` (4562–4581) prefers the notice's own `enablingTool` over the code table. `installRegisteredToolNames` (`registry.ts:973`) validates hint names.
- **Persisted state and invariants.** Watch rows are capped at `MAX_ASSET_WATCH_ROWS = 48` and paused-id lists at `MAX_ASSET_WATCH_PAUSED_ORDERS = 8` (`observe-views.ts:2409,2415`); rows sorted by service state then id.
- **Observation / alert.** `projectAssetWatch` (2544–2696) projects each infrastructure asset with `assetId`, `kind`, `condition`, `serviceState`, `affects`, `enablingTool`, `pausedWorkOrderIds` (2671–2685). `ASSET_WATCH_KIND_BY_INFRASTRUCTURE_KIND.lane = 'lane'` (2435); `ASSET_WATCH_AFFECTS_BY_KIND.lane = ['field_access']` (2459) — no `drainage`, although lane is a drainage kind; `STATUS_TOOL_BY_WATCH_KIND.lane = 'get_infrastructure_status'` (2516). Pause reason `field blocked by ` maps to recovery tool `repair_infrastructure_asset` (2489).
- **Ledger / NAV settlement.** None (read-only).
- **Exact source symbols.** `get_infrastructure_status` (registry/infrastructure.ts:418), `projectAssetWatch` (`observe-views.ts:2544`), `ASSET_WATCH_AFFECTS_BY_KIND` (2452), `noticeEnablingTool` (`observe-alerts.ts:4562`), `observe.ts#buildObservation`.
- **Evidence class.** source-verified.

## Entity-specific checks

- Status discloses condition, due day, overdue days, failed state and next enabling tool — PASS (427–445).
- Night failure/due notices disclose state and next tool — PASS (3291–3302).
- `noticeEnablingTool` honours `notice.enablingTool` — PASS (4571–4580).
- **Gap:** the asset-watch row omits `dueDay`, `overdueDays`, `daysUntilDue`, `serviceFactor`, `serviceAvailable`, `fieldId` and blocking detail that the status tool publishes; an agent reading only `observation.infrastructure` sees a coarser picture at the same persisted state — LN-STATUS-FIELD-PARITY (Low).
- **Gap:** `ASSET_WATCH_AFFECTS_BY_KIND.lane` lacks `drainage` even though a failed lane derates tile drainage via `field.drainage.assetServiceFactor` — LN-WATCH-AFFECT-DRAINAGE (Low).

## Resolved since prior audit

- Confirmed current: `observe-views.ts` honours `notice.enablingTool` through `noticeEnablingTool` (observe-alerts.ts:4571–4580), and failure notices carry `failedAssetIds` + enablingTool. Still open: the two observation-drift findings above.

## Findings

- **LN-STATUS-FIELD-PARITY (Low)** and **LN-WATCH-AFFECT-DRAINAGE (Low)** — see `findings-and-fixes.md`.

Back to the [pack index](README.md).
