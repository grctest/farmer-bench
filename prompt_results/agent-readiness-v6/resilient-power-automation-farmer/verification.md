# Verification — resilient-power automation farmer

## Method

Read the assigned prompt in full; read the non-test `lat.md/` implementation-map and focus docs plus root `README.md`/`CHANGELOG.md`; traced current `src/` from tool registration through schema fallback, dispatcher, handlers, engine helpers, Night callers, observation, NAV and invariants. Prior audit reports were not used as authority.

## Read list (exact paths)

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/tool-catalog.md`, `lat.md/land-water.md`, `lat.md/scheduler.md`, `lat.md/machinery-labor.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`
- `src/farmbench/engine/power-system.ts` (read: `reportGridOutage`, `advancePowerNight`, `generatorUsable`, `powerAvailable`, `installedAutomationLoadKw`)
- `src/farmbench/engine/automation-assets.ts`, `automation.ts`, `automation-effects.ts`, `scheduler/index.ts`, `scheduler/carry-over.ts`, `infrastructure-assets.ts`, `market-system.ts`, `drying.ts`, `scoring.ts`, `ledger.ts`, `observe.ts`
- `src/farmbench/tools/registry.ts`, `tools/input-schema-fallbacks.ts` + generated JSON, `tools/registry/operations.ts`, `infrastructure.ts`, `scheduler.ts`, `field-work.ts`, `housing.ts`, `observability.ts`
- `src/farmbench/runner/dispatcher.ts`, `runner/tool-validation.ts`, `tools/registry-types.ts`

## Evidence labels and limitations

- **source-verified**: cited lines/symbols read in the current tree; live callers verified (`automation.ts:638`, `scheduler/index.ts:1445,1526,1788,1858`, `registry/scheduler.ts:353,1251`, `registry/operations.ts:860,904`).
- **committed-artifact**: published reference is dated scripted-driver evidence only.
- **historical**: prior audit findings not used as authority.
- **runtime-probed**: none. No `bun test`, check chain, CLI, script, dispatcher probe or provider was run.
- No seed, rulesetId or opening scenario was executed; horizon is the nominal 365-day standard season.
- Concurrent edits produced transient `Input/output error` on some reads; affected files were retried and re-read before inclusion. Negative claims were cross-checked with repeat scans.
