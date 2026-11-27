# Verification — lender-covenant collateral farmer

## Method

Read the assigned prompt in full; read the non-test `lat.md/` implementation-map and focus docs plus root `README.md`/`CHANGELOG.md`; traced current `src/` from tool registration through schema fallback, dispatcher, handlers, Night lending, observation, ledger/NAV and invariants. Prior audit reports were not used as authority.

## Read list (exact paths)

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/tool-catalog.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/enterprise-economics.md`, `lat.md/land-water.md`, `lat.md/scoring.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`
- `src/farmbench/engine/lender.ts` (`covenantInputsFromState`, `covenantResults`, `covenantRemedy`, `eligibleCollateralFromState`, `borrowingBaseFromState`, `recordCollateralPledge`, `recordLienRelease`, `lienSaleGuard`, `lenderPackageStatus`, `rolloverOperatingLine`, `guaranteePricingCents`), `engine/finance/lending-night.ts`, `engine/finance-system.ts`, `engine/finance.ts`, `engine/credit.ts`, `engine/calibrated-finance.ts`, `engine/ledger.ts`, `engine/scoring.ts`
- `src/farmbench/tools/registry/finance.ts`, `finance-credit.ts`, `markets.ts`, `machinery.ts`, `logistics.ts`, `market-channels.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts` + generated JSON
- `src/farmbench/runner/dispatcher.ts`, `runner/tool-validation.ts`, `tools/registry-types.ts`, `engine/state/invariants.ts`

## Evidence labels and limitations

- **source-verified**: cited lines/symbols read in the current tree; Night callers verified (`lending-night.ts:89,164`, `finance-system.ts`).
- **committed-artifact**: published reference is dated scripted-driver evidence only.
- **historical**: prior audit IDs not used as authority.
- **runtime-probed**: none. No `bun test`, check chain, CLI, script, dispatcher probe or provider was run.
- No seed, rulesetId or opening scenario was executed; horizon is the nominal 365-day standard season.
- Concurrent edits produced transient `Input/output error` on some reads/writes; affected files were retried or staged through `/tmp` before inclusion.
