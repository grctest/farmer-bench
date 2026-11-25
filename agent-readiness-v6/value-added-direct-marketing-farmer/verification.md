# Verification — value-added + direct-marketing farmer

## Documents read

- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/crop-operations.md`, `lat.md/marketing-channels.md`, `lat.md/enterprise-economics.md`, `lat.md/compliance-trade.md`, `lat.md/livestock-systems.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`
- Root `README.md`, `CHANGELOG.md`, `agent-readiness-v6/README.md`
- `prompts/10-value-added-direct-marketing-farmer.md` (full)

## Source modules read or symbol-inspected

`src/farmbench/tools/registry.ts`, `src/farmbench/tools/registry-types.ts`, `src/farmbench/runner/tool-validation.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/engine/value-added-processing.ts`, `src/farmbench/engine/postharvest.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/engine/market-sale-paths.ts`, `src/farmbench/engine/markets.ts`, `src/farmbench/engine/marketing-contracts.ts`, `src/farmbench/engine/specialty-contracts.ts`, `src/farmbench/engine/direct-channels.ts`, `src/farmbench/engine/food-safety.ts`, `src/farmbench/engine/chain-audit.ts`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/engine/animal-enterprises.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/state/invariants-extra.ts`, `src/farmbench/tools/registry/value-added-processing.ts`, `src/farmbench/tools/registry/market-channels.ts`, `src/farmbench/tools/registry/markets.ts`, `src/farmbench/tools/registry/markets-specialty.ts`, `src/farmbench/tools/registry/crop-animal-expansion.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`.

All cited paths/symbols were verified to exist in the current tree before citation.

## Evidence classes used

- **source-verified** for registry/handler/engine/Night/ledger/NAV traces.
- **committed-artifact** for current `lat.md/` docs and root `README.md`/`CHANGELOG.md`.
- No **runtime-probed** evidence. No tests, check chain, CLI commands, scripts, runtime probes, or live providers were run.

## Caveat

Source snapshot only. A parallel A1–A16 remediation stream may have edited source after this audit; no change was assumed landed and no source was edited here.

## Unresolved checks

- Dispatcher reachability for every named tool; exported schema parity under a provider.
- Fixed-seed 365-day run, payback, second batch/sale cycle, withdrawal traceability end to end, and year-boundary invariants.
- Whether the concurrent remediation already changed `sell_direct`'s gate or the postharvest unit handling.
