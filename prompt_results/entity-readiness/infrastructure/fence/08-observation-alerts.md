# Stage 8 — Observation and alerts

**Stage verdict: Partially functional** — the status tool and the notice stream disclose a failed fence with an actionable enabling tool, but the ambient `AssetWatchView` row omits the due day and overdue days (`FN-OBSERVATION-FIELD-PARITY`), and same-year re-failures can be silent (`FN-CONSTRUCT-NOTICE-STAMP`).

**Entity:** one `fence`. **Seed / ruleset / opening / horizon:** `fence-audit-140` / `standard` / `standard` / 365 days. All rows **source-verified**.

## Complete trace

| Item | Record |
|---|---|
| Public tool / exact schema | `get_infrastructure_status` (`operations`, `get_infrastructure`, phase `'*'`, order 59.94) — generated schema keeps only identity/filter/paging keys for a read tool. `get_observation`/`buildObservation` carries `observation.infrastructure.assetWatch`. |
| Registration / availability predicate | Status read is admitted in all five phases; asset watch is a read-only projection inside `buildObservation` (`observe.ts:2800`). |
| Handler | `infrastructureToolEntries[3].invoke` (`infrastructure.ts:424–469`) maps every asset to `{...asset, overdueDays, daysUntilDue, enablingTool, serviceFactor, serviceAvailable, ...block fields}`. |
| Engine mutation | None (read-only). `projectAssetWatch` (`observe-views.ts:2544–2695`) builds rows from persisted records: `fence → gate` kind, `condition = asset.conditionPct`, `serviceState` from `infrastructureKindFactor`, `affects = ['theft']`, `enablingTool` of `repair_infrastructure_asset` (failed), `inspect_infrastructure_asset` (overdue) or a status tool. |
| Scheduler / Night caller | `buildObservation` is the reporting pass (slot 16 of `CANONICAL_SYSTEM_ORDER`, reserved/no factory); notices come from the Night pass (stage 3). |
| Persisted state / invariants | All fields derived from persisted `InfrastructureAssetState`; no writes. |
| Observation / alert | `INFRASTRUCTURE_FAILED*`, `INFRASTRUCTURE_INSPECTION_DUE` notices carry `failedAssetIds` and `enablingTool`; `noticeEnablingTool` (`observe-alerts.ts:4567–4580`) resolves the notice's own `enablingTool` before the code map, and `observe-views.ts:5186` attaches it to the observation notice. `actionableNotices` are prioritised under the notice cap (`:5200–5209`). |
| Ledger / NAV settlement | None. |
| Exact source symbols | `get_infrastructure_status` (`infrastructure.ts:418`), `AssetWatchView` (`observe.ts:2662–2670`), `projectAssetWatch` (`observe-views.ts:2544`), `ASSET_WATCH_KIND_BY_INFRASTRUCTURE_KIND.fence = 'gate'` (`:2437`), `noticeEnablingTool` (`observe-alerts.ts:4567`). |

## Evidence matrix

| Gate | Status | Evidence class | Source |
|---|---|---|---|
| Exposed | PASS — one status tool and one asset-watch projection, both provider-visible | source-verified | `infrastructure.ts:415`, `observe.ts:2800` |
| Reachable | PASS — status read is phase `'*'`; notice stream is ambient | source-verified | `infrastructure.ts:421` |
| Executed | PASS — status returns condition, due day, overdue days, failed, enabling tool | source-verified | `infrastructure.ts:427–468` |
| Effective | **PARTIAL** — `AssetWatchView` has only assetId/kind/condition/serviceState/affects/enablingTool/pausedWorkOrderIds: no `dueDay` or numeric `overdueDays`, so the ambient view cannot show *when* the fence is due, only that the enabling tool flips | source-verified | `observe.ts:2662–2670`, `observe-views.ts:2597–2613` |
| Observable / recoverable | **PARTIAL** — first failure is fully disclosed; stale notice stamps after construct repair can silence a re-failure (FN-CONSTRUCT-NOTICE-STAMP) | source-verified | `infrastructure-assets.ts:3224–3237` |
| Settled / durable | PASS — read-only projection; no settlement effect | source-verified | `observe-views.ts:2544` |
| Repeatable / economical | PASS technically; projection deterministically derived from persisted state | source-verified | `MAX_ASSET_WATCH_ROWS = 48` |

**Finding links:** `FN-OBSERVATION-FIELD-PARITY` (Low), `FN-CONSTRUCT-NOTICE-STAMP` (Medium).
