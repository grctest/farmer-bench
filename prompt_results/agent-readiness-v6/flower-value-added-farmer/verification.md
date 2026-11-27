# Verification — flower value-added farmer (v6)

## Documents read

- `prompts/97-flower-value-added-farmer.md` (full).
- All non-test `lat.md/*.md` (excluding tests/cache), notably `crop-operations.md`, `marketing-channels.md`, `enterprise-economics.md`, `compliance-trade.md`, `crops.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `invariants.md`, `scoring.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`.
- `README.md`, `CHANGELOG.md`.
- Current source traced: `tools/registry.ts`, `runner/dispatcher.ts`, `runner/tool-validation.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts`, `catalog/schemas.ts`, `engine/postharvest.ts`, `engine/value-added-processing.ts`, `engine/storage-logistics.ts`, `engine/market-sale-paths.ts`, `engine/food-safety.ts`, `engine/chain-audit.ts`, `engine/crop-completion.ts`, `engine/certifications.ts`, `engine/labor-system.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/nav.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`, `engine/state/storage-state.ts`, plus registry entry files `value-added-processing.ts`, `crop-animal-expansion.ts`, `markets.ts`, `market-channels.ts`, `compliance.ts`, `finance-credit.ts`, `profit-levers.ts`, `field-work.ts`.

## Evidence classes used

- **source-verified** for all evidence rows/findings, each with a current `file#symbol:line`.
- **committed-artifact** for the scripted-year baseline (`README.md:3`): seed 1 −2,103,118, seed 2 −2,968,792, seed 3 +431,722 cents — whole-farm, not a flower value-added comparator.
- **historical** for reused prior IDs after independent confirmation.
- **source-derived arithmetic** used only to establish absence (e.g. no flower key in `PROCESSING_LINES` or `rawInputProductId`), never to assert runtime success. **Nothing runtime-probed.**

## Explicit non-execution

No `bun test`, check chain, CLI command, script, fixed-seed dispatcher probe, or live provider was run; no probe authorization was given. No repository file outside `agent-readiness-v6/flower-value-added-farmer/` was modified. Source, tests, `lat.md/`, `AGENTS.md`, prompts, the v6 README index and all other folders are untouched.

## Source-snapshot caveat

Findings reflect the working tree at read time; older postharvest defects are closed (`postharvest.ts#lotQuantityKg:166`, `#pruneProcessedDays:235`) and not reopened.

## Unresolved checks

- No fixed-seed flower value-added run executed; no flower raw input, line, packaging, finished-good price, or lineage exists to run one.
- Packaging effects, flower spoilage observability, and year-boundary invariants are unobserved.
- Lint, typecheck and `lat check` were not run per the source-only instruction.
