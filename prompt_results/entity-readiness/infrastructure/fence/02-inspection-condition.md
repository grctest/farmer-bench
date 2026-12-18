# Stage 2 — Inspection and condition decay

**Stage verdict: Fully functional**

**Entity:** one `fence`, due day 140. **Seed / ruleset / opening / horizon:** `fence-audit-140` / `standard` / `standard` / 365 days. No dispatcher probe; risk arithmetic is **source-verified** over the seeded `machinery` stream.

## Complete trace

| Item | Record |
|---|---|
| Public tool / exact schema | `inspect_infrastructure_asset` (`operations`, action `inspect_infrastructure`, phase `M/A/E`, order 59.92). Generated schema admits `assetId`/`asset_id` (and `kind` in fallback keys); handler reads `assetId` and requires `context.seed`. |
| Registration / availability predicate | Always admitted and phase-gated to M/A/E; no domain prerequisite. Rejects with `VALIDATION_ERROR` when `context.seed` is empty (`infrastructure.ts:270–276`). |
| Handler | `infrastructureToolEntries[1].invoke` (`infrastructure.ts:267–295`) calls `inspectInfrastructureAsset(state, assetId, context.seed)`; unknown id → `UNKNOWN_ID`; failure → code `INSPECTION_DEFECT` with `{asset, failed}`. |
| Engine mutation | `inspectInfrastructureAsset` (`infrastructure-assets.ts:908–966`): `risk = min(0.95, ((100−conditionPct)/100)×0.3 + overdue×0.002)` (lines 923–926), draw `uniform(seed,'machinery',clock.day,'infrastructure:<assetId>',0)` (927–933). On `draw < risk` and not already failed: sets `failed`, `failedYearIndex`, `failedDay` and `conditionPct = max(0, conditionPct − 15)` (939–951). A passed draw stamps `lastInspectedYearIndex`/`lastInspectedDay` (942–943). Calls `applyInfrastructureServiceDerates`. |
| Scheduler / Night caller | Inspection is agent-invoked; the Night pass is the complementary failure path (stage 3). No automatic inspection. |
| Persisted state / invariants | `lastInspectedDay`/`lastInspectedYearIndex` are written as a pair; `assertInfrastructureState` enforces the pair and bounds condition 0–100 (`:3066–3073`, `:3048`); `lastDueNoticeYearIndex` is cleared on inspection (`withoutDueNoticeStamp`). |
| Observation / alert | Returned `asset` includes condition, due day and stamps; `get_infrastructure_status` recomputes `overdueDays`; `projectAssetWatch` flips `enablingTool` to `inspect_infrastructure_asset` when overdue. |
| Ledger / NAV settlement | No cash posts on inspection itself. The one-time 15-point condition loss flows into `scoring.ts#infrastructureAssetNavValueCents` (basis × condition). A newly failed asset also subtracts `repairCostCents` once in NAV. |
| Exact source symbols | `inspectInfrastructureAsset` (`:909`), `infrastructureOverdueDays` (`infrastructure-service.ts:87`), `uniform` (`core/rng.ts#uniform`), `applyInfrastructureServiceDerates` (`:242`). |

## Evidence matrix

| Gate | Status | Evidence class | Source |
|---|---|---|---|
| Exposed | PASS — one registration, schema admits `assetId`, seed supplied by context | source-verified | `infrastructure.ts:259–297` |
| Reachable | PASS — no hidden state; seed provided by `ToolInvocationContext` | source-verified | `dispatcher.ts#invokeTool` |
| Executed | PASS — formula and stream match the prompt exactly | source-verified | `infrastructure-assets.ts:923–951` |
| Effective | PASS — passed inspection stamps last-inspected; failed draw sets `failed` + 15-point loss | source-verified | `infrastructure-assets.ts:939–952` |
| Observable / recoverable | PASS — `INSPECTION_DEFECT` + status read + enabling tool | source-verified | `infrastructure.ts:283–286`, `:432–437` |
| Settled / durable | PASS — condition and failure stamps survive the tick; invariant checks paired dates | source-verified | `invariants.ts:233` |
| Repeatable / economical | PASS technically — re-inspecting a failed asset does not re-charge the 15-point loss (`newlyFailed` guard); economics not re-probed | source-verified | `infrastructure-assets.ts:939` |

**Due-day clock across a year boundary:** `infrastructureOverdueDays` uses `(yearIndex − origin)×365 + day − dueDay`, with `origin = lastInspectedYearIndex ?? registeredYearIndex ?? yearIndex−1` (`infrastructure-service.ts:87–99`), so an uninspected fence does not reset overdue at rollover. **source-verified**.

**Finding links:** none.
