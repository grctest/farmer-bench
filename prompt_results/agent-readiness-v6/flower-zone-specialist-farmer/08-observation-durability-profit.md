# Stage 8 - Observation, durability, profit

Persona: flower-zone specialist farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Zone alerts include flower-specific values | source-verified | `src/farmbench/engine/zone-observability.ts` (`cutCount`, `flowerGrade`, `vaseLifeDaysRemaining`, lines 488-490/639-641); `#buildZoneAlerts` | ZO-05 resolved |
| Observation aggregates zone alerts | source-verified | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` | Live callers |
| Ledger postings are balanced | source-verified | `src/farmbench/engine/ledger.ts#postLedgerEntry` | Balanced only |
| Scoring reads NAV | source-verified | `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/state/nav.ts#detailedNavSync` | Holding + forced-liquidation marks |
| Invariants after Night/boundary | source-verified | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | Every validated tick |
| Zoned flower cuts bypass the cooler gate | source-verified | `src/farmbench/engine/crop-zones.ts#harvestZone` has no `flowerCoolingGate` call; whole-field path does (`crop-completion.ts#applyFlowerHarvestCompletion`) | F96-02 |
| Per-zone profit reconciliation | not established | - | Requires a fixed-seed dispatcher run

## Trace

- Public tool/action + schema: `get_zone_alerts`, `get_observation`, `get_nav_breakdown`, scoring at year end.
- Registration/availability: observe/finance reads.
- Handler: zone-observability and observation projections.
- Engine mutation: none for reads; Night settles.
- Scheduler/Night: full night pass.
- Persisted state/invariants: zones, lots, ledger.
- Observation/alert: zone and farm alerts.
- Ledger/NAV: NAV and liquidation basis.
- Repeatability: second cycle across year boundary.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes. Effective: yes. Observable: yes. Settled: yes. Repeatable: yes by design. Economical: **not verified**.

Stage verdict: technically durable (source-verified); profit not established.
