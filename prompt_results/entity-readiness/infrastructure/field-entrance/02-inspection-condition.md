# Stage 2: Inspection and condition decay

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe re-run).

Persona: seed `'3'`, ruleset `standard`, opening `standard`, horizon 365 days / 1,460 ticks. Runtime behavior not re-probed.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `inspect_infrastructure_asset` registered once at order 59.92, phase `M/A/E`, no placeholder. |
| Reachable | PASS | Available in morning/afternoon/evening; the handler requires a non-empty `context.seed`, which the run supplies; a missing seed fails with `VALIDATION_ERROR` rather than a silent no-op. |
| Executed | PASS | Handler calls `inspectInfrastructureAsset(state, assetId, context.seed)` and returns `INSPECTION_DEFECT` on a failed draw (`registry/infrastructure.ts:267-295`). |
| Effective | PASS | Seeded draw from `machinery` stream keyed `infrastructure:<id>`; on a newly failed draw sets `failed`/`failedYearIndex`/`failedDay` and applies `max(0, conditionPct − 15)`; a pass stamps `lastInspectedYearIndex`/`lastInspectedDay`. |
| Observable and recoverable | PASS | Result data returns the updated asset and `failed`; `get_infrastructure_status` and Night notices disclose due/overdue and the next tool. |
| Settled and durable | PASS | State persisted and service derates re-derived via `applyInfrastructureServiceDerates`; `assertInfrastructureState` requires paired inspection date fields and a failure date when `failed`. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run executed. |

## Complete trace

- **Public tool / action / schema.** `inspect_infrastructure_asset` = `{ domain:'operations', action:'inspect_infrastructure', phase:'M/A/E' }`, required `assetId|asset_id` (`tools/registry.ts:584`), generated keys `assetId, asset_id, kind` (`input-schema-fallbacks.ts:185`).
- **Registration & availability predicate.** Single `infrastructureToolEntries` entry at order 59.92; `providerVisibleTools` admits it; phase gate M/A/E only.
- **Handler.** `registry/infrastructure.ts:267-295`: rejects absent run seed, resolves asset, maps a thrown `RangeError` to `UNKNOWN_ID`, and returns `INSPECTION_DEFECT` when `result.failed`.
- **Engine mutation.** `inspectInfrastructureAsset` (`infrastructure-assets.ts:909-966`): `overdue = infrastructureOverdueDays(state, existing)`; `risk = min(0.95, ((100-conditionPct)/100)*0.3 + overdue*0.002)` (lines 923-926); `draw = uniform(seed, 'machinery', state.clock.day, 'infrastructure:<assetId>', 0)` (927-933); `failed = draw < risk`; `newlyFailed = failed && existing.failed !== true` (939); on newly failed writes `failed:true`, `failedYearIndex`, `failedDay` and `conditionPct: max(0, existing.conditionPct − 15)` (944-951); on every pass/fail writes `lastInspectedYearIndex`/`lastInspectedDay` (942-943); re-applies service derates (956-962).
- **Scheduler/Night caller.** Inspection is synchronous (tool); the resulting `failed`/condition is consumed by `advanceInfrastructureNight` (`infrastructure-assets.ts:3182-3207`) and by the scheduler field gate (`scheduler/index.ts:972`).
- **Persisted state & invariants.** `InfrastructureAssetState.conditionPct`, `lastInspectedYearIndex`, `lastInspectedDay`, `failed*`. `assertInfrastructureState` checks `condition(asset.conditionPct)`, paired inspection date fields and `failedYearIndex`/`failedDay` when failed (`infrastructure-assets.ts:3048,3066-3089`).
- **Observation/alert.** Tool result and `get_infrastructure_status` (`enablingTool: inspect_infrastructure_asset` when overdue); Night emits `INFRASTRUCTURE_INSPECTION_DUE` with `enablingTool: inspect_infrastructure_asset` (`infrastructure-assets.ts:3291-3302`); notices flow into observation with `notice.enablingTool` honoured (`observe-views.ts:5186-5195`).
- **Ledger/NAV settlement.** No cash posts on inspection. Condition and `failed` feed the single NAV pricer `infrastructureAssetNavValueCents` (`scoring-nav-helpers.ts:27-40`); a newly failed asset carries one published repair-cost write-down.
- **Exact source symbols.** `inspectInfrastructureAsset` (`infrastructure-assets.ts:909`); `infrastructureOverdueDays` (`infrastructure-service.ts:87-99`); `uniform` (`core/rng.ts`); `applyInfrastructureServiceDerates` (`infrastructure-service.ts:242-271`).

## Entity-specific checks

- Risk formula is exactly `min(0.95, ((100−condition)/100)×0.3 + overdue×0.002)` — PASS (lines 923-926).
- Seeded stream is `machinery` with coordinate `infrastructure:<assetId>` — PASS (927-933).
- Newly failed asset gets the one-time `max(0, conditionPct − 15)` loss; re-inspecting an already failed asset does not re-apply it — PASS (939-951).
- Passed inspection updates `lastInspectedYearIndex`/`lastInspectedDay` — PASS (942-943).
- Due-day clock across a year boundary: `infrastructureOverdueDays` uses `(yearIndex − origin)*365 + day − dueDay` with origin `lastInspectedYearIndex ?? registeredYearIndex ?? yearIndex−1` (`infrastructure-service.ts:87-99`), so inspected assets re-base each year and un-inspected assets accumulate across the boundary — PASS.

## Findings

No stage-specific finding. Open items are in [findings-and-fixes.md](findings-and-fixes.md).

## Resolved since prior audit

Nothing specific to this stage; the prior pack recorded no open finding here.

Back to the [pack index](README.md).
