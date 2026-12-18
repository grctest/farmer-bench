# Stage 2: Inspection and condition decay

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe).

Persona: seed `gate-audit-140`, ruleset `standard`, opening `standard`, horizon 365 days.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `inspect_infrastructure_asset` registered once (order 59.92, `M/A/E`) |
| Reachable | PASS | requires a non-empty run seed from `ToolInvocationContext`; no other hidden prerequisite |
| Executed | PASS | handler routes to `inspectInfrastructureAsset`, returns `INSPECTION_DEFECT` or `OK` |
| Effective | PASS | exact risk formula; failed draw stamps failure and applies the 15-point condition loss |
| Observable and recoverable | PASS | asset result returned; pass updates `lastInspectedDay`/`lastInspectedYearIndex`; failure names `repair_infrastructure_asset` |
| Settled and durable | PASS | asset array rewritten immutably; `applyInfrastructureServiceDerates` refreshes field seams; invariant dates paired |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed |

## Complete trace

- **Public tool / schema.** `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` → `inspect_infrastructure_asset` (59.92, domain `operations`, action `inspect_infrastructure`, phase `M/A/E`). Schema admits `assetId`/`asset_id` via `COMMON_TOOL_ARG_KEYS`; the handler reads `stringArg(input, 'assetId')` (alias normalized by `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`).
- **Reachability.** The handler rejects a missing/empty `context.seed` with `VALIDATION_ERROR` (`src/farmbench/tools/registry/infrastructure.ts` lines 269–276). The seed is the run seed threaded by the dispatcher; no caller-supplied risk value is accepted.
- **Handler.** Calls `inspectInfrastructureAsset(state, assetId, context.seed)`; unknown id → `UNKNOWN_ID`; result code `INSPECTION_DEFECT` on a failed draw, else `OK`; `data = { asset, failed }`.
- **Engine mutation.** `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset` (lines 909–966): `risk = min(0.95, ((100−conditionPct)/100)×0.3 + overdue×0.002)`; draw via `uniform(seed, 'machinery', state.clock.day, 'infrastructure:<assetId>', 0)`; `failed = draw < risk`; `newlyFailed = failed && existing.failed !== true`; on `newlyFailed` it stamps `failed`, `failedYearIndex`, `failedDay` and `conditionPct = max(0, conditionPct − 15)`. Every inspected asset gets `lastInspectedYearIndex`/`lastInspectedDay`. Re-inspecting an already-failed asset cannot charge the 15-point loss twice.
- **Overdue clock.** `src/farmbench/engine/infrastructure-service.ts#infrastructureOverdueDays` uses `origin = lastInspectedYearIndex ?? registeredYearIndex ?? yearIndex−1` and `(yearIndex−origin)×365 + day − dueDay`, so the 140-day due day advances across the year boundary and overdue days are not reset by a new year. Source-derived note: the clock uses `state.clock` while the Night caller passes the just-closed `clock`; the one-day skew is immaterial to the 0.002/day term and is not reported as a finding.
- **Scheduler / Night.** The same 15-point loss is applied by `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight` on a Night-detected failure (stage 3). Inspection itself is synchronous (no work order).
- **Persistence / invariants.** Rewritten asset array plus `applyInfrastructureServiceDerates` (from `infrastructure-service.ts`); `assertInfrastructureState` requires paired inspection dates and a failure date when `failed === true`.
- **Observation.** The instruction notice on failure names `repair_infrastructure_asset` and `INFRASTRUCTURE_FAILED_<KIND>` codes are emitted on Night (stage 3); the status tool publishes `overdueDays` and `daysUntilDue`.

## Entity-specific checks

- Formula constants, stream name (`machinery`) and coordinate (`infrastructure:<id>`) match the prompt — source-verified.
- A passed inspection updates both `lastInspectedYearIndex` and `lastInspectedDay` — source-verified.
- The 15-point loss is applied only on a *newly* failed asset (inspection) and on a Night-detected failure — source-verified.
- No runtime probe: a failed/success draw sequence was not re-rolled on seed `gate-audit-140`.

## Findings

- No stage-specific finding. Back to the [pack index](README.md).
