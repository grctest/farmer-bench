# Verification — high-input premium flower farmer (v6)

## Documents read

- `prompts/94-high-input-flower-farmer.md` (full).
- All non-test `lat.md/*.md` (excluding tests/cache), notably `crops.md`, `crop-operations.md`, `spatial-realism.md`, `spatial-internals.md`, `precision-agronomy.md`, `marketing-channels.md`, `enterprise-economics.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `invariants.md`, `scoring.md`, `navigation.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`.
- `README.md`, `CHANGELOG.md`.
- Current source traced: `tools/registry.ts`, `runner/dispatcher.ts`, `runner/tool-validation.ts`, `tools/registry-types.ts`, `catalog/schemas.ts`, `catalog/data/markets/markets.json`, `engine/transplants.ts`, `engine/protected-cultivation.ts`, `engine/greenhouse-climate.ts`, `engine/agronomy.ts`, `engine/bees.ts`, `engine/apiary-gates.ts`, `engine/postharvest.ts`, `engine/market-sale-paths.ts`, `engine/specialty-contracts.ts`, `engine/marketing-contracts.ts`, `engine/buyer-standing.ts`, `engine/storage-logistics.ts`, `engine/crop-completion.ts`, `engine/labor-system.ts`, `engine/scheduler/index.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/nav.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`, plus registry entry files `greenhouse.ts`, `crop-animal-expansion.ts`, `markets.ts`, `market-channels.ts`, `markets-specialty.ts`, `observability.ts`, `profit-levers.ts`, `registry-work-orders.ts`, `tools/livestock/apiary.ts`.

## Evidence classes used

- **source-verified** for all evidence rows/findings, each with a current `file#symbol:line`.
- **committed-artifact** for the scripted-year baseline (`README.md:3`): seed 1 −2,103,118, seed 2 −2,968,792, seed 3 +431,722 cents — whole-farm, not protected-flower payback.
- **historical** for reused prior IDs after independent confirmation.
- **source-derived arithmetic** used only to establish the zero flower pollination factor and other absences, never to assert runtime success. **Nothing runtime-probed.**

## Explicit non-execution

No `bun test`, check chain, CLI command, script, fixed-seed dispatcher probe, or live provider was run; no probe authorization was given. No repository file outside `agent-readiness-v6/high-input-flower-farmer/` was modified. Source, tests, `lat.md/`, `AGENTS.md`, prompts, the v6 README index and all other folders are untouched.

## Source-snapshot caveat

Findings reflect the working tree at read time; older postharvest defects are closed (`postharvest.ts#lotQuantityKg:166`, `#pruneProcessedDays:235`) and not reopened.

## Unresolved checks

- No fixed-seed protected-flower run executed; no flower id, transplant, grade, pollination contract, florist program, or cooler exists to run one.
- Payback, year-boundary invariants for a protected flower stand, and terminal settlement are unobserved.
- Lint, typecheck and `lat check` were not run per the source-only instruction.
