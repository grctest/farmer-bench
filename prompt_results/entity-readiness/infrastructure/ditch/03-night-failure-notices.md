# Stage 3: Night failure and notices

**Stage verdict: Fully functional (source-verified).** No runtime probe was performed.

## Persona / frame

Seed `ditch-audit-1`, ruleset `standard`, opening `standard`, horizon 365 days. Night failure draws use `uniform(seed, 'machinery', day, 'infrastructure-night:<year>:<id>', 0)`.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | Night failure is engine-owned; notices are published through the observation slice (`buildObservation`). |
| Reachable | PASS | A non-empty run seed and an uninspected asset at/after due day are the only prerequisites. |
| Executed | PASS | `advanceInfrastructureNight` is called from `automation.ts` Night pass. |
| Effective | PASS | Failed draw sets `failed`/`failedYearIndex`/`failedDay` and applies `max(0, conditionPct-15)`; service factor is refreshed. |
| Observable and recoverable | PASS | `INFRASTRUCTURE_FAILED` + kind-specific `INFRASTRUCTURE_FAILED_DITCH` notices carry ids and `repair_infrastructure_asset`. |
| Settled and durable | PASS | Notice stamps suppress repeats; asset state and drainage factor persist; invariant gate validates. |
| Repeatable and economical | Not re-probed | No fixed-seed run executed. |

## Complete trace

- **Public tool / action + schema.** No direct tool; the Night pass is reached via the ordinary phase close (`end_day`/night automation). Notices surface through `observation.notices` (`buildObservation`, observe.ts:4013).
- **Registration / availability predicate.** `automation.ts#runNightAutomations` runs the infrastructure Night pass on every Night tick; assets absent ⇒ no-op tail (`advanceInfrastructureNight` lines 3172–3178).
- **Handler / engine mutation.** `engine/infrastructure-assets.ts#advanceInfrastructureNight` (3167):
  - For each non-failed, not-inspected-this-year asset at/after due day: `risk = min(0.9, ((100-conditionPct)/100)*0.2 + overdueDays*0.002)` (3186–3189), `draw = uniform(seed,'machinery',day,'infrastructure-night:<year>:<id>',0)` (3190–3196); on `draw < risk`, set `failed:true`, `failedYearIndex`, `failedDay`, `conditionPct = max(0, conditionPct-15)` (3198–3205).
  - Due-notice candidates (unfailed, not inspected this year, day ≥ dueDay, no `lastDueNoticeYearIndex` this year) are stamped `lastDueNoticeYearIndex` (3208–3219); failure-notice candidates are stamped `lastFailureNoticeYearIndex` (3224–3237).
  - Notices emitted (3283–3317): `INFRASTRUCTURE_INSPECTION_DUE` (enabling `inspect_infrastructure_asset`) or `INFRASTRUCTURE_FAILED` (enabling `repair_infrastructure_asset`, `failedAssetIds`), plus kind-specific `infrastructureFailureCode(kind)` → `INFRASTRUCTURE_FAILED_DITCH`.
  - Newly-failed drainage field ids feed `applyStorageNightTail` runoff persistence (3244–3252, 3320–3323); `applyPumpDependentOrderExposure` follows (3320).
- **Scheduler / Night caller.** `engine/automation.ts:556` calls `advanceInfrastructureNight(state, clock, seed)`; `automation` is a `CANONICAL_SYSTEM_ORDER` tick slot (tick.ts) and `runTick` checks invariants.
- **Persisted state and invariants.** `extendedSystems.infrastructure.assets` and `notices[]`; `assertInfrastructureState` (3021) validates failure dates and condition.
- **Observation / alert.** Notice text names kind, id and enabling tool; status tool and asset watch point a failed ditch at `repair_infrastructure_asset`.
- **Ledger / NAV settlement.** No cash posts at failure; NAV falls via condition and the one failure write-down (Stage 9).
- **Evidence class.** source-verified; the seeded draw outcome was not re-probed.

## Entity-specific checks (ditch)

- Night risk is `min(0.9, ...)` as published and distinct from inspection's `min(0.95, ...)`; both apply the same -15 condition loss on a new failure.
- A failure is never silent: both a generic `INFRASTRUCTURE_FAILED` and a `INFRASTRUCTURE_FAILED_DITCH` notice are emitted with the id and repair tool. A notice without a state change does not occur — failure and condition loss are written in the same pass.
- `lastDueNoticeYearIndex` / `lastFailureNoticeYearIndex` suppress repeats per year; `repairInfrastructureAsset` / `clearLinkedStorageFailure` clear both stamps (`withoutNoticeStamps`, line 295) so a later failure in the same year notifies again.
- Due-day clock and overdue arithmetic are cross-year (Stage 2).

## Resolved since prior audit

- Confirmed current: `lastDueNoticeYearIndex` suppresses repeat due notices (infrastructure-assets.ts:3213); seed-driven failures carry kind-specific codes (3313). No new finding.

## Findings

- No stage-specific finding. Runtime failure probability for seed `ditch-audit-1` was not re-probed.

Back to the [pack index](README.md).
