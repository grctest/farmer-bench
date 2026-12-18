# Stage 1 — Identity, registration and discovery

**Stage verdict: Fully functional**

**Entity:** one `fence` (livestock/boundary). **Seed / ruleset / opening / horizon:** `fence-audit-140` / `standard` / `standard` (canonical) / 365 days. No dispatcher probe was run; all rows are **source-verified** unless marked **committed-artifact**.

## Complete trace

| Item | Record |
|---|---|
| Public tool / exact schema | `register_infrastructure_asset` (`operations`, action `register_infrastructure`, phase `M/A/E`, order 59.91). No hand-written schema; provider-facing schema is generated from `fallbackArgKeysFor` (`assetId`/`asset_id`, `kind`, plus common ids) and narrowed by `mutationToolArgKeys`; caller `conditionPct`, `dueDay`, `repairCostCents` are ignored and echoed in `ignoredArgs`. `get_infrastructure_status` (order 59.94, phase `'*'`) is the discovery read. |
| Registration / availability predicate | `TOOL_REGISTRY` frozen name index throws on duplicate names at construction (`registry.ts#TOOL_BY_NAME`, line 908–916). No `prerequisite`/`available` gate on the infrastructure tools; `isAgentAdmitted` (`placeholder !== true && agentSafe !== false`), so provider-visible via `providerVisibleTools()` and `exportToolSchemas()`. |
| Handler | `infrastructureToolEntries[0].invoke` (`tools/registry/infrastructure.ts:142–255`): validates `kind` against `INFRASTRUCTURE_ASSET_KINDS`, defaults `assetId` to `${kind}-${day}`, checks `fieldId`, checks `MAX_INFRASTRUCTURE_ASSETS`, quotes `infrastructureRegistrationCostCents(assetKind)`, checks cash, posts the capital entry, then calls `addInfrastructureAsset`. |
| Engine mutation | `addInfrastructureAsset` (`infrastructure-assets.ts:729–781`): rejects unknown kind, duplicate id, full inventory, unknown field, negative repair cost; sets `conditionPct: condition(100)`, `dueDay: input.dueDay ?? infrastructureDueDay(kind)` = **140** for fence, `registeredYearIndex: state.clock.yearIndex`, then `applyInfrastructureServiceDerates`. |
| Scheduler / Night caller | Not applicable at registration. The tool posts cash synchronously; the asset becomes visible to the Night pass on the next night tick. |
| Persisted state / invariants | `extendedSystems.infrastructure.assets[]` `InfrastructureAssetState`; `assertInfrastructureState` (`infrastructure-assets.ts:3021–3090`) bounds 1–365 due day, 0–100 condition, unique ids, ≤100 assets, valid field refs and paired inspection dates; called by `state/invariants.ts#assertStateInvariants` (line 233). |
| Observation / alert | `get_infrastructure_status` publishes the full asset plus `overdueDays`, `daysUntilDue`, `enablingTool`; `projectAssetWatch` maps `fence → gate` watch kind (`observe-views.ts#ASSET_WATCH_KIND_BY_INFRASTRUCTURE_KIND`, line 2437). |
| Ledger / NAV settlement | Registration posts `structures` debit / `cash` credit of `costCents = infrastructureRegistrationCostCents('fence') = 100_000` (**committed-artifact** constant `infrastructure-service.ts:69–78`). `repairCostCents` is derived engine-side as `max(1, round(cost × 0.15))` = 15,000; caller cannot forge it. `scoring.ts#infrastructureAssetNavValueCents` prices the basis once. |
| Exact source symbols | `INFRASTRUCTURE_ASSET_KINDS` (`infrastructure-assets.ts:162`), `INSPECTION_DUE_DAY.fence = 140` (`infrastructure-service.ts:46`), `infrastructureDueDay` (`:58`), `infrastructureRegistrationCostCents` (`:69`), `addInfrastructureAsset` (`:729`), `MAX_INFRASTRUCTURE_ASSETS = 100` (`:279`), `assertInfrastructureState` (`:3021`), `infrastructureToolEntries` (`registry/infrastructure.ts:131`). |

## Evidence matrix

| Gate | Status | Evidence class | Source |
|---|---|---|---|
| Exposed | PASS — exactly one `register_infrastructure_asset` and one `get_infrastructure_status` entry; no placeholder/shadow | source-verified | `registry.ts#TOOL_BY_NAME`, `infrastructureToolEntries` |
| Reachable | PASS — operations domain has no hidden prerequisite; cash gate is explicit with `borrow_operating_line` hint | source-verified | `infrastructure.ts:183–194`, `registry.ts#availableToolsForState` |
| Executed | PASS — synchronous ledger + asset mutation; duplicate/full-cash paths fail closed | source-verified | `infrastructure.ts:195–254` |
| Effective | PASS — published 140-day due and 100,000c basis persisted; caller-supplied economics ignored | source-verified / committed-artifact | `infrastructure-service.ts:46,69`, `infrastructure-assets.ts:765–773` |
| Observable / recoverable | PASS — status read discloses due day, overdue days and enabling tool | source-verified | `infrastructure.ts:424–469` |
| Settled / durable | PASS — single capital posting; invariant bounds survive the tick | source-verified | `ledger.ts#postLedgerEntry`, `invariants.ts:233` |
| Repeatable / economical | Technical PASS (id uniqueness enforced); economics not re-probed | source-verified | `addInfrastructureAsset` duplicate guard |

**Finding links:** none. Stage owns no open findings.
