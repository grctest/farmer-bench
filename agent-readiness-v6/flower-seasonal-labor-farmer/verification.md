# Verification — flower seasonal-labor farmer (v6)

## Documents read

- `prompts/98-flower-seasonal-labor-farmer.md` (full).
- All non-test `lat.md/*.md` (excluding tests/cache), notably `machinery-labor.md`, `scheduler.md`, `crop-operations.md`, `crops.md`, `marketing-channels.md`, `compliance-trade.md`, `finance.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `invariants.md`, `scoring.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`.
- `README.md`, `CHANGELOG.md`.
- Current source traced: `tools/registry.ts`, `runner/dispatcher.ts`, `runner/tool-validation.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts`, `catalog/data/markets/markets.json`, `engine/labour-management.ts`, `engine/labour-ramp.ts`, `engine/workforce.ts`, `engine/worker-performance.ts`, `engine/crew-morale.ts`, `engine/safety.ts`, `engine/labour-compliance.ts`, `engine/owner-exposure.ts`, `engine/labor-system.ts`, `engine/scheduler/index.ts`, `engine/crop-completion.ts`, `engine/direct-channels.ts`, `engine/buyer-standing.ts`, `engine/market-sale-paths.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`, plus registry entry files `labor.ts`, `labor-payroll.ts`, `labor-training.ts`, `labor-performance.ts`, `workforce.ts`, `delegation.ts`, `compliance.ts`, `market-channels.ts`, `observability.ts`, `registry-work-order-zones.ts`.

## Evidence classes used

- **source-verified** for all evidence rows/findings, each with a current `file#symbol:line`.
- **committed-artifact** for the scripted-year baseline (`README.md:3`): seed 1 −2,103,118, seed 2 −2,968,792, seed 3 +431,722 cents — whole-farm, not a crew-flower comparator.
- **historical** for reused prior IDs after independent confirmation.
- **source-derived arithmetic** used only for absence (e.g. no cut action in the registry/fallback keys), never to assert runtime success. **Nothing runtime-probed.**

## Explicit non-execution

No `bun test`, check chain, CLI command, script, fixed-seed dispatcher probe, or live provider was run; no probe authorization was given. No repository file outside `agent-readiness-v6/flower-seasonal-labor-farmer/` was modified. Source, tests, `lat.md/`, `AGENTS.md`, prompts, the v6 README index and all other folders are untouched.

## Source-snapshot caveat

Findings reflect the working tree at read time; older postharvest defects are closed (`postharvest.ts#lotQuantityKg:166`, `#pruneProcessedDays:235`) and not reopened.

## Unresolved checks

- No fixed-seed seasonal-crew flower run executed; no flower cutting task, per-stem rate, or florist delivery commitment exists to run one.
- Crew-to-cut binding, delivery-miss alerts, and per-cut NAV attribution are unobserved.
- Lint, typecheck and `lat check` were not run per the source-only instruction.
