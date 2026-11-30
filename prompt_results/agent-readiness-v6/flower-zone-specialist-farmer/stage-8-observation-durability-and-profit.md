# Stage 8 — Observation, durability, profit (source-verified, `realism_v1`)

Control: seed **1** recorded (not executed), ruleset **`standard`** (zone claims qualified as `realism_v1`-gated), scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Zone alerts, ledger/NAV, and invariants persist after Night and a year boundary.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| zone alerts | `engine/zone-observability.ts#buildZoneAlerts`, `observe-alerts.ts#domainObservationAlerts` | source-verified | **ZO-05 fixed** |
| consolidated observation | `engine/observe.ts#buildObservation` | source-verified | supported |
| ledger / NAV | `postLedgerEntry`, `scoreFarmRun`, `state/nav.ts#detailedNavSync` | source-verified | supported |
| invariants | `assertStateInvariants`, `assertHistoryAndGradedLots` | source-verified | supported |
| zone reachability under control | `realism_v1` gate | source-verified | **ZO-04 (open)** |

**Trace:** cuts → zone alerts → ledger/NAV → Night/year settlement → invariants. Technical support **partial** (ZO-04 reachability, AUD-02 calibration). Economic viability **not verifiable** from source and reported separately.

**Verdict: partial (technical); economic verdict not verifiable.**

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `zoneStandPlanterParity` (0 callers), `zone-observability.ts#cutCount/flowerGrade`, `buildZoneAlerts`, `get_zone_detail`. Historical stage analysis above is retained.
