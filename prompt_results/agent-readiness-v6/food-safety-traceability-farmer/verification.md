# Verification — food-safety traceability farmer

## Method

Read the assigned prompt in full; read the non-test `lat.md/` implementation-map and focus docs plus root `README.md`/`CHANGELOG.md`; traced current `src/` from `TOOL_REGISTRY` through schema fallback, dispatcher, handlers, engine gates, Night settlement, observation, ledger/scoring and invariants. Prior audit folders were not used as authority.

## Read list (exact paths)

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/tool-catalog.md`, `lat.md/compliance-trade.md`, `lat.md/livestock-systems.md`, `lat.md/marketing-channels.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`
- `src/farmbench/tools/registry.ts`, `tools/input-schema-fallbacks.ts` (incl. generated JSON), `tools/registry/w3-read-tools.ts`, `tools/registry/foundation.ts`, `tools/registry/markets.ts`, `tools/registry/logistics.ts`, `tools/registry/food-safety-residue-lab.ts`, `tools/registry/value-added-processing.ts`
- `src/farmbench/tools/livestock/registry-livestock-husbandry.ts`, `registry-livestock-sales.ts`, `registry-livestock.ts`
- `src/farmbench/engine/food-safety.ts`, `livestock-health.ts`, `livestock-sale-gate.ts`, `value-added-processing.ts`, `postharvest.ts`, `elevator.ts`, `market-system.ts`, `operations-log.ts`, `verification.ts`, `chain-audit.ts`, `lifecycle-chains.ts`, `ledger.ts`, `scoring.ts`, `observe.ts`, `state/invariants.ts`

## Evidence labels and limitations

- **source-verified**: every cited line/symbol was read directly in the current tree.
- **committed-artifact**: `docs/reference/scripted-year-baseline.json` is dated evidence for the scripted driver only.
- **historical**: prior audit findings were not used to establish status; prior IDs appear only in the index for continuity.
- **runtime-probed**: none. No `bun test`, check chain, CLI, script, dispatcher probe or provider was run, so no claim of runtime success is made.
- No seed, rulesetId or opening scenario was executed; horizon is the nominal 365-day standard season.
- Concurrent agents were editing the working tree during this audit; several reads returned transient `Input/output error`. Each affected symbol was re-read or cross-checked before being cited. A clean full-tree caller scan was used for negative (absent-caller) claims, and any symbol first reported missing was re-verified before inclusion.
