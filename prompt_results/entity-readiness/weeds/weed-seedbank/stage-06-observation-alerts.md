# Stage 6 — Observation and alerts — `weed-seedbank`

The agent can see the raw bank through `get_field_status`, a binned stage band plus next enabling tool through `buildObservation`, and a noisy weeds reading plus advice through `scout_field`. There is no dedicated weed alert kind in `observe-alerts.ts`, so an agent that does not read fields or scout gets no pressure disclosure.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `get_field_status` publishes raw `weedSeedbank` | source-verified | PASS | src/farmbench/tools/registry/observability.ts:669 |
| Observation publishes stage band, pressure, rowCrop, injury risk, enabling tool | source-verified | PASS | src/farmbench/engine/observe-views.ts:1697-1728; src/farmbench/engine/observe.ts:721-730 |
| `scout_field` publishes noisy weeds and actionable advice | source-verified | PASS | src/farmbench/tools/registry/field-work.ts:614, :624-640 |
| No weed/carryover/resistance alert kind | source-verified | FINDING (Medium) | grep over src/farmbench/engine/observe-alerts.ts: zero matches |
| Observation hides raw seedbank by design | source-verified | PARTIAL | src/farmbench/engine/observe-views.ts:1713 |

## Full trace

- **Public tool/action + exact schema.** `get_field_status` (observability.ts:317), `scout_field` (field-work.ts:403-406). Both provider-visible; `scout_field` admits `zoneId`/`zone_id` for zone scoping.
- **Registration and availability predicate.** `TOOL_REGISTRY` (registry.ts:401-450), `providerVisibleTools` (:541-543), `availableToolsForState` (:519-538). No weed-state prerequisite.
- **Handler.** `getFieldStatus` readout; `scout_field` computes `pestPressureComponents`, `fieldPestQuality` with the live seedbank (field-work.ts:450-476), then emits noisy `weeds` and `advice`.
- **Engine mutation.** Observation is read-only; scouting writes a dated `scoutingHistory` record used by the spray threshold gate.
- **Scheduler/Night caller.** `buildObservation` (observe.ts:2170) runs in the reporting pass after tick systems, so it sees the same-day seedbank.
- **Persisted state and invariants.** No mutation; `scoutingHistory` bounded by `SCOUTING_HISTORY_LIMIT` (precision-agronomy doc).
- **Observation/alert.** Stage band `small`/`medium`/`large` maps to 0.25/0.6/0.9; `weedControl` omitted at `large` stage (observe-views.ts:1719-1726) so the agent is told to spray instead. No alert kind exists.
- **Ledger/NAV settlement.** Scouting posts its own fee; seedbank disclosure itself posts nothing.
- **Exact source symbols.** observability.ts:317, :669-670; field-work.ts#scout_field:403-643, :450-476, :605-641; observe.ts#buildObservation:2170, :721-730; observe-views.ts:1697-1728; observe-alerts.ts (no weed kind).
- **Evidence class.** source-verified; runtime not re-probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PARTIAL. Settled n/a. Repeatable PASS.

## Stage verdict

**Partially functional** — disclosure exists on three surfaces but no alert proactively surfaces an actionable weed threshold.
