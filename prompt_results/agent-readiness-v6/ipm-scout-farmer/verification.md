# Verification — IPM threshold-scout farmer

## Method

Read the assigned prompt in full; read the non-test `lat.md/` implementation-map and focus docs plus root `README.md`/`CHANGELOG.md`; traced current `src/` from tool registration through schema fallback, dispatcher, handlers, engine helpers, Night callers, observation, settlement and invariants. Prior audit reports were not used as authority.

## Read list (exact paths)

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/tool-catalog.md`, `lat.md/precision-agronomy.md`, `lat.md/compliance-trade.md`, `lat.md/crops.md`, `lat.md/weather.md`, `lat.md/crop-operations.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`
- `src/farmbench/tools/registry/field-work.ts` (`scout_field`, `spray_field`), `field-work-advisory.ts` (`pestEpidemiologyAdvice`), `field-work-resistance.ts` (`sprayThresholdBlock`), `info-economy.ts` (`scout_field_visit`), `info-records.ts` (`appendFieldScoutingObservation`), `labor.ts`
- `src/farmbench/engine/pests.ts`, `scouting.ts`, `agronomy.ts`, `beneficials.ts`, `application-constraints.ts`, `crop-operations.ts`, `crop-interventions.ts`, `harvest.ts`, `markets.ts`, `ledger.ts`, `scoring.ts`, `observe.ts`
- `src/farmbench/tools/registry-work-orders.ts`, `registry-work-order-activation.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts` + generated JSON
- `src/farmbench/runner/dispatcher.ts`, `runner/tool-validation.ts`, `tools/registry-types.ts`, `engine/state/invariants.ts`

## Evidence labels and limitations

- **source-verified**: cited lines/symbols read in the current tree; negative caller claims were checked with repeated full-tree scans (`pestDegreeDayPressure` has only its definition).
- **committed-artifact**: published reference is dated scripted-driver evidence only.
- **historical**: prior audit IDs not used as authority.
- **runtime-probed**: none. No `bun test`, check chain, CLI, script, dispatcher probe or provider was run.
- No seed, rulesetId or opening scenario was executed; horizon is the nominal 365-day standard season.
- Concurrent edits produced transient `Input/output error` on some reads; affected files were retried and re-read before inclusion.
