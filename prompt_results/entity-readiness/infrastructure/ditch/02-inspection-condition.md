# Stage 2: Inspection and condition decay

**Stage verdict: Fully functional (source-verified).** No runtime probe was performed.

## Persona / frame

Seed `ditch-audit-1`, ruleset `standard`, opening `standard`, horizon 365 days. Inspection draws on the seeded `machinery` stream coordinate `infrastructure:<id>`.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `inspect_infrastructure_asset` registered once, provider-visible, phase `M/A/E`. |
| Reachable | PASS | Known `assetId` and a non-empty run seed; unknown id/seed absence are specific codes. |
| Executed | PASS | Handler calls `inspectInfrastructureAsset`; formula and draw are live. |
| Effective | PASS | Failed draw sets `failed`/`failedYearIndex`/`failedDay` and applies `max(0, conditionPct-15)`; passed draw stamps inspection date. |
| Observable and recoverable | PASS | Returns `INSPECTION_DEFECT` or `OK` with the updated asset; status tool shows overdue/next tool. |
| Settled and durable | PASS | Asset state persists; `applyInfrastructureServiceDerates` refreshes the drainage factor; invariant gate validates dates. |
| Repeatable and economical | Not re-probed | No fixed-seed run executed. |

## Complete trace

- **Public tool / action + schema.** `inspect_infrastructure_asset` / `action: 'inspect_infrastructure'`, phase `M/A/E`, at `tools/registry/infrastructure.ts:261`; reads `assetId`; requires `context.seed` (lines 270–276).
- **Registration / availability predicate.** Registered once; no placeholder; provider schema admits `assetId` (identity arg for a mutation tool).
- **Handler.** Lines 267–295: seed guard → `inspectInfrastructureAsset(state, assetId, context.seed)` → `INSPECTION_DEFECT` on a failed draw, `OK` otherwise; unknown id → `UNKNOWN_ID` with original state.
- **Engine mutation.** `engine/infrastructure-assets.ts#inspectInfrastructureAsset` (909):
  - `overdue = infrastructureOverdueDays(state, asset)` (922; `infrastructure-service.ts:87`, cross-year via `registeredYearIndex`/`lastInspectedYearIndex`).
  - `risk = min(0.95, ((100-conditionPct)/100)*0.3 + overdue*0.002)` (923–926).
  - `draw = uniform(seed, 'machinery', clock.day, 'infrastructure:<id>', 0)` (927–933); `failed = draw < risk` (934).
  - `newlyFailed = failed && existing.failed !== true` (939); on newly failed, adds `failed:true`, `failedYearIndex`, `failedDay`, `conditionPct = max(0, conditionPct-15)` (944–951); re-inspection never double-charges the -15.
  - Passed draw always stamps `lastInspectedYearIndex`/`lastInspectedDay` (942–943); clears the due-notice stamp (941).
  - Calls `applyInfrastructureServiceDerates` (956).
- **Scheduler / Night caller.** Inspection is agent-invoked; the Night failure roll is `advanceInfrastructureNight` (Stage 3).
- **Persisted state and invariants.** Updated `InfrastructureAssetState`; `assertInfrastructureState` (3021) checks paired inspection dates and failure dates and condition bounds.
- **Observation / alert.** Result returns the asset; `get_infrastructure_status` publishes condition, overdue days, days-until-due and enabling tool (`inspect_infrastructure_asset` when overdue, `repair_infrastructure_asset` when failed).
- **Ledger / NAV settlement.** Inspection itself posts no cash; a failed draw lowers NAV through `infrastructureAssetNavValueCents` (condition × basis minus one failure write-down, see Stage 9).
- **Evidence class.** source-verified; the specific seed draw was not re-probed.

## Entity-specific checks (ditch)

- Risk formula is exactly the published one; the `machinery` stream with coordinate `infrastructure:<id>` is source-verified (not runtime-verified).
- The -15 condition loss is applied only on a *newly* failed asset; the same loss is applied by the Night path on a Night-detected failure (Stage 3).
- Due-day clock crosses year boundaries through `infrastructureOverdueDays`: origin is `lastInspectedYearIndex ?? registeredYearIndex ?? yearIndex-1`, and overdue = `max(0, (yearIndex-origin)*365 + day - dueDay)`.
- "Condition decay" is event/overdue driven: `conditionPct` starts at 100 and falls on failure, inspection defect, storm/flood or storage explosion; there is no unconditional daily decay of infrastructure condition. Risk still rises with overdue days even at condition 100.

## Resolved since prior audit

- No new remediation item applies to this stage; the unified asset watch projects persisted rows (observe-views.ts:2544) as the prior lead stated, re-verified in source.

## Findings

- No stage-specific finding. The risk draw itself was not re-probed (source-only).

Back to the [pack index](README.md).
