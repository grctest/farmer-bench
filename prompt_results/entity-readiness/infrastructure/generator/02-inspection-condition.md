# Stage 2: Inspection and condition decay

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `inspect_infrastructure_asset` registered once, `phase: 'M/A/E'`, domain `operations` |
| Reachable | PASS | requires run seed (session always has one), asset id; no hidden precondition |
| Executed | PASS | handler calls `inspectInfrastructureAsset` with session seed |
| Effective | PASS | risk `min(0.95, ((100−condition)/100)×0.3 + overdue×0.002)`, failure stamps and −15 condition on a newly failed asset; pass stamps `lastInspected*` |
| Observable and recoverable | PASS | `INSPECTION_DEFECT` result code and `INFRASTRUCTURE_INSPECTION_DUE` notice name `inspect_infrastructure_asset` |
| Settled and durable | PASS | persisted stamp set, service derates reapplied, invariant-checked |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run; economics reported separately |

## Complete trace (source-verified)

- **Public tool / action + exact schema.** `infrastructure.ts#infrastructureToolEntries` order 59.92 `name: 'inspect_infrastructure_asset'`, `action: 'inspect_infrastructure'`, `phase: 'M/A/E'`; provider keys include `assetId`/`asset_id` (`input-schema-fallbacks.json#tools.inspect_infrastructure_asset`). Handler (261–296) requires `context.seed` and returns `INSPECTION_DEFECT` on a failed draw, `OK` otherwise, `UNKNOWN_ID` on a bad id.
- **Registration / availability predicate.** Single registry entry; no `available`/`prerequisite`; `providerVisibleTools` admits it.
- **Handler.** `infrastructure.ts:267–295` reads `assetId`, calls `inspectInfrastructureAsset(state, assetId, seed)`; a thrown error maps to `UNKNOWN_ID`.
- **Engine mutation.** `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset` (909–966): `overdue = infrastructureOverdueDays(state, existing)`; `risk = min(0.95, ((100−conditionPct)/100)*0.3 + overdue*0.002)`; draw `uniform(seed, 'machinery', state.clock.day, 'infrastructure:<assetId>', 0)`; `failed = draw < risk`; `newlyFailed = failed && !existing.failed`; the updated asset clears `lastDueNoticeStamp`, sets `lastInspectedYearIndex`/`lastInspectedDay` unconditionally, and on a newly failed asset sets `failed/failedYearIndex/failedDay` and `conditionPct: max(0, conditionPct − 15)`. `#infrastructure-service.ts#infrastructureOverdueDays` (87–99) origins at `lastInspectedYearIndex ?? registeredYearIndex ?? yearIndex−1` so the due clock crosses year boundaries.
- **Scheduler/Night caller.** Inspection is synchronous (tool call); the Night counterpart is `advanceInfrastructureNight` (stage 3).
- **Persisted state and invariants.** `InfrastructureAssetState` condition/due/lastInspected/failed fields (183–214), validated by `#assertInfrastructureState` (3021–3164) and the hub `#assertStateInvariants` (invariants.ts:233).
- **Observation/alert.** `get_infrastructure_status` exposes `overdueDays`, `daysUntilDue`, `enablingTool` (infrastructure.ts:430–437); the Night inspection-due notice names the same tool (stage 3).
- **Ledger/NAV settlement.** No cash posts on inspection. NAV moves only through the persisted condition/failure seam in `#infrastructureAssetNavValueCents` (scoring-nav-helpers.ts:27–40).

## Entity-specific checks

- The seeded coordinate is `infrastructure:<id>` on the `machinery` stream — source-verified at infrastructure-assets.ts:927–933.
- A passed inspection updates both inspection stamps; a failed one applies the one-time −15 condition loss only when `existing.failed !== true` (re-inspection never double-charges).
- Overdue arithmetic uses absolute year/day so a never-inspected generator registered in year 0 is overdue from day 101 of that year and stays overdue into year 1. Source-derived, not runtime-probed.

## Findings

- No stage-specific finding.

Back to the [pack index](README.md).
