# Stage 5 - Infrastructure (assets, inspection, repair, capital treatment)

Verdict: **Fully functional** technically, with the capital-treatment finding from stage 2. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset` registered once.
| Reachable | pass | Requires cash and inventory capacity (registration refuses a full inventory).
| Executed | pass | `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` includes ditches, culverts, lanes and entrances; `#advanceInfrastructureNight` rolls seeded failures and emits notices, called from `src/farmbench/engine/automation.ts#runNightAutomations`; repair restores condition.
| Effective | pass | `#infrastructureBlocksField` blocks field work only for failed access/drainage assets; `src/farmbench/engine/infrastructure-service.ts#infrastructureFieldGate` names the failed ids and repair tool; `#drainageAssetServiceFactor` derates drainage.
| Observable / recoverable | pass | Notices are kind-specific with ids; the asset watch lists paused orders.
| Settled / durable | pass | Unique asset ids; `#assertInfrastructureState` validates bounds.
| Repeatable / economical | pass | Multiple assets/repairs per year.

## Trace

- Engine: `INFRASTRUCTURE_ASSET_KINDS`, `infrastructureBlocksField`, `advanceInfrastructureNight`, `assertInfrastructureState`, `runNightAutomations`, `runScheduler`.
- Tools: infrastructure registry.
- Persisted state: `extendedSystems.infrastructure.assets`.

## Notes

The repair cash treatment is recorded as D-01 in stage 2/findings (tile repair posts to `structures` instead of `repairs`).
