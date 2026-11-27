# Verification — flower-zone specialist farmer (v6)

## Documents read

- `prompts/96-flower-zone-specialist-farmer.md` (full).
- All non-test `lat.md/*.md` (excluding tests/cache), notably `spatial-realism.md`, `spatial-internals.md`, `crops.md`, `crop-operations.md`, `scheduler.md`, `invariants.md`, `state-seams.md`, `scoring.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `finance.md`, `navigation.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`.
- `README.md`, `CHANGELOG.md`.
- Current source traced: `tools/registry.ts`, `runner/dispatcher.ts`, `runner/tool-validation.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts`, `catalog/schemas.ts`, `engine/field-zones.ts`, `engine/crop-zones.ts`, `engine/zone-fanout.ts`, `engine/zone-observability.ts`, `engine/phenology.ts`, `engine/yield.ts`, `engine/postharvest.ts`, `engine/value-added-processing.ts`, `engine/storage-logistics.ts`, `engine/market-sale-paths.ts`, `engine/crop-completion.ts`, `engine/labor-system.ts`, `engine/scheduler/index.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/nav.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`, `engine/state/storage-state.ts`, plus registry entry files `advanced-systems.ts`, `observability.ts`, `markets.ts`, `market-channels.ts`, `crop-animal-expansion.ts`, `registry-work-order-zones.ts`, `registry-work-order-harvest.ts`, `field-work.ts`.

## Evidence classes used

- **source-verified** for all evidence rows/findings, each with a current `file#symbol:line`.
- **committed-artifact** for the scripted-year baseline (`README.md:3`): seed 1 −2,103,118, seed 2 −2,968,792, seed 3 +431,722 cents — whole-farm, not a per-zone flower comparator.
- **historical** for reused prior IDs after independent confirmation.
- **source-derived arithmetic** used only to establish absence (e.g. one crop id at rollup, no cut-number key), never to assert runtime success. **Nothing runtime-probed.**

## Explicit non-execution

No `bun test`, check chain, CLI command, script, fixed-seed dispatcher probe, or live provider was run; no probe authorization was given. No repository file outside `agent-readiness-v6/flower-zone-specialist-farmer/` was modified. Source, tests, `lat.md/`, `AGENTS.md`, prompts, the v6 README index and all other folders are untouched.

## Source-snapshot caveat

Findings reflect the working tree at read time; older postharvest defects are closed (`postharvest.ts#lotQuantityKg:166`, `#pruneProcessedDays:235`) and not reopened.

## Unresolved checks

- No fixed-seed zoned flower run executed; no flower id, stem unit, cut counter, or per-zone provenance exists to run one.
- Per-zone repeat-cut parity, cross-zone NAV allocation, and year-boundary invariants are unobserved.
- Lint, typecheck and `lat check` were not run per the source-only instruction.
