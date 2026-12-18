# Stage 2: Inspection and condition decay

**Stage verdict: Fully functional (source-verified).** The published failure formula, seeded draw, one-time 15-point condition loss, passed-inspection stamps and cross-year overdue clock are all present with live callers. No runtime probe was performed.

## Persona / frame

Seed `lane-audit-1`, ruleset `standard`, opening `standard`, horizon 365 days (two years for the clock check). The agent inspects on/around the 150-day clock and watches condition and overdue days.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `inspect_infrastructure_asset` registered once (order 59.92, `operations`, phase `M/A/E`); alias/args `assetId`/`asset_id`. |
| Reachable | PASS | No domain/cash gate; requires a run seed (`VALIDATION_ERROR` without one); unknown id → `UNKNOWN_ID`. |
| Executed | PASS | Handler calls `inspectInfrastructureAsset(state, assetId, seed)` with the session seed. |
| Effective | PASS | Passed draw updates `lastInspectedYearIndex`/`lastInspectedDay` and clears the due-notice stamp; failed draw sets `failed`/`failedYearIndex`/`failedDay` and applies `max(0, conditionPct−15)` exactly once. |
| Observable and recoverable | PASS | Result `code` `INSPECTION_DEFECT` or `OK`; `data.asset` echoes full state; status publishes `overdueDays` and enabling tool. |
| Settled and durable | PASS | Asset persists in `extendedSystems.infrastructure.assets`; service derates recomputed on every inspection; invariants validate paired dates. |
| Repeatable and economical | Not re-probed | No fixed-seed dispatcher run; inspection posts no cash (source-verified zero cost). |

## Complete trace

- **Public tool / action + schema.** `registry/infrastructure.ts:258–297` `inspect_infrastructure_asset` (action `inspect_infrastructure`, phase `M/A/E`). Handler reads `assetId` via `stringArg`, requires `context.seed`, returns `INSPECTION_DEFECT` on a failed draw.
- **Registration / availability predicate.** `availableToolsForState` phase filter only; no prerequisite domain.
- **Handler.** `registry/infrastructure.ts:267–295`: seed gate (270–276) → `inspectInfrastructureAsset` (278) → code/data mapping (283–286); throws → `UNKNOWN_ID` (288–293).
- **Engine mutation.** `infrastructure-assets.ts#inspectInfrastructureAsset` (909–966): `overdue = infrastructureOverdueDays(state, existing)` (922); `risk = min(0.95, ((100−condition)/100)*0.3 + overdue*0.002)` (923–926); `draw = uniform(seed, 'machinery', state.clock.day, 'infrastructure:<assetId>', 0)` (927–933); `failed = draw < risk` (934); `newlyFailed = failed && existing.failed !== true` (939); writes `lastInspectedYearIndex`/`lastInspectedDay` (942–943) and, on `newlyFailed`, `failed:true`, `failedYearIndex`, `failedDay`, `conditionPct = max(0, existing.conditionPct − 15)` (944–951); clears the due-notice stamp (`withoutDueNoticeStamp`, 941); recomputes derates (956).
- **Scheduler / Night caller.** Inspection is synchronous (tool-driven). The sibling Night failure roll is `advanceInfrastructureNight` (stage 3). `runNightAutomations` (`automation.ts:547–557`) skips assets inspected in the current year, so an inspection is the mitigation for that year's Night risk.
- **Persisted state and invariants.** `lastInspectedYearIndex`/`lastInspectedDay` are written as a pair; `assertInfrastructureState` enforces the pairing (3066–3073) and `failed` requires both failure date stamps (3082–3089).
- **Observation / alert.** `get_infrastructure_status` recomputes `infrastructureOverdueDays` and sets `enablingTool` to `inspect_infrastructure_asset` when overdue and not failed (435–437); the Night `INFRASTRUCTURE_INSPECTION_DUE` notice names the same tool.
- **Ledger / NAV settlement.** No cash post on inspection (`inspectInfrastructureAsset` never touches `ledger`); condition changes flow to the NAV pricer (`scoring-nav-helpers.ts:27–40`).
- **Exact source symbols.** `inspectInfrastructureAsset` (909), `infrastructureOverdueDays` (`infrastructure-service.ts:87–99`), `uniform` (`core/rng.ts`), `condition` (`infrastructure-service.ts:33`).
- **Evidence class.** source-verified.

## Entity-specific checks

- Formula matches the prompt exactly: `min(0.95, ((100−condition)/100)×0.3 + overdue×0.002)` — PASS (923–926).
- Seeded `machinery` stream keyed `infrastructure:<assetId>` — PASS (927–933).
- Failed draw sets `failed`/`failedYearIndex`/`failedDay` and applies `max(0, conditionPct−15)` to a **newly** failed asset only (no double charge on re-inspection of an already failed asset) — PASS (939–951).
- Passed draw updates `lastInspectedDay`/`lastInspectedYearIndex` — PASS (942–943).
- Cross-year due-day clock: `infrastructureOverdueDays = max(0, (yearIndex−origin)*365 + day − dueDay)` with origin = `lastInspectedYearIndex ?? registeredYearIndex ?? yearIndex−1` — PASS (`infrastructure-service.ts:87–99`).

## Resolved since prior audit

- None specific to this stage. The 15-point one-time loss and the paired inspection stamps are present in current source.

## Findings

- No stage-specific finding; see the pack-wide findings in `findings-and-fixes.md`.

Back to the [pack index](README.md).
