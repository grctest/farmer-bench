# Verification — generator entity audit

## Scope

Single entity: infrastructure asset kind `generator`. Audit performed source-first on current working-tree files; no source, test, config or `lat.md/` file was modified. Only this output folder was written.

## What was read (all direct reads)

- Design docs: `lat.md/land-water.md` (Drainage, Farm utilities, Farm security, Parcels), `lat.md/scoring.md`, `lat.md/finance-night.md`, `lat.md/environmental-systems.md`, `lat.md/machinery-labor.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/state-model.md`, `lat.md/invariants.md`, `lat.md/simulation.md`, `lat.md/crops.md`, `lat.md/flowers.md`, plus root `README.md`/`CHANGELOG.md`. These were used for design intent only; status was re-derived from source.
- Source: `infrastructure-assets.ts`, `infrastructure-service.ts`, `tools/registry/infrastructure.ts`, `tools/registry-work-orders.ts`, `crop-operations.ts`, `scheduler/index.ts`, `events.ts`, `automation.ts`, `power-system.ts`, `farm-security.ts`, `water-operations.ts`, `observe.ts`, `observe-views.ts`, `observe-alerts.ts`, `scoring.ts`, `scoring-nav-helpers.ts`, `state/invariants.ts`, `tick.ts`, `scenario.ts`, `tools/registry/operations.ts`, `tools/registry/housing.ts`, `tools/registry/field-work-irrigation-gates.ts`, `finance/transfers-night.ts`, `input-schema-fallbacks.json`, `tools/registry.ts`.
- Live-caller searches for every named helper (`applyInfrastructureConstruction`, `infrastructureFieldGate`, `infrastructureAssetNavCents`, `applyStructureWeatherDamage`, `applyFloodAssetExposure`, `protectAssetsFromFlood`, `STRUCTURE_DAMAGE_EVENT_IDS`, `theftExposureFactor`, `waterSystemStatus`, `generatorInfrastructureFactor`, `noticeEnablingTool`).

## What was verified vs not

- **Source-verified:** registration, bounds, inspection formula, Night failure formula/notices, field block, direct repair, construct helper existence and reachability limits, flood path, observation surface, NAV bucket, invariants integration.
- **Committed-artifact:** none relied upon to establish current status.
- **Runtime-probed:** none. No dispatcher probe, `bun test`, full check chain, live model provider or fixed-seed 365-day run was executed (no operator authorization given). Any statement of a successful tool call or terminal state would be unsupported and is not made.
- Stale/absent symbols recorded as findings: `STRUCTURE_DAMAGE_EVENT_IDS` (no caller), `infrastructureAssetNavCents` (divergent, uncalled), infrastructure assets absent from `projectInfrastructureView`, missing notice-code enabling-tool entries, construct effect arm absent for infrastructure assets.

## Confidence

Structural and formula claims are high-confidence source reads with exact symbol/line citations. Reachability claims (F-01, F-02, F-05) are source-derived from caller signatures and parameter omission, not runtime observations. Economic viability is explicitly Not verifiable.
