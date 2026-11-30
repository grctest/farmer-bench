# Verification — The seed-production farmer

Control: seed **1** recorded (not executed); ruleset **`standard`**; scenario **`standard`**; canonical `buildStartingState`; horizon **365 days / 1460 ticks**. No dispatcher probe or live model provider (no authorization): runtime **not runtime-probed**. Evidence: source-verified / committed-artifact / historical.

## Method

Read the current `lat.md/` map (including `plan-prompts.md`, `marketing-channels.md`, `enterprise-economics.md`, `remediation-state.md`, `agent-readiness.md`), `README.md`, `CHANGELOG.md` source-first, then re-derived claims directly from `src/farmbench/` following `TOOL_REGISTRY` → visibility/schema → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/NAV → invariants. Searched for callers of every named helper; every prior finding was re-checked against current source.

## Claims re-verified this run

| Prior claim | Current source | Result |
|---|---|---|
| caller flags + fine idempotency (SP-01) | `activation.ts:653-655,675`, `planting.ts:878`, `specialty-contracts.ts:604-631` | **reproduces** |
| no seed NAV bucket (SP-02) | `scoring.ts`/`nav.ts`/`scoring-nav-helpers.ts` have no seed line | **reproduces** |
| SKU gate fail-open (SP-03) | `specialty-contracts.ts:592-602` | **reproduces** |
| cited symbols resolve | `specialty-contracts.ts:345,348,551,592`, `inputs.ts:496` | **source-verified** |

## Limits

- No runtime probe/authorization: dispatcher success, fine posting, activation blocking, and seed-1 profitability are not claimed. `bun test`, full check chain, and live providers not run, per prompt.
- Committed artifacts (`CHANGELOG.md`, `lat.md/` docs) are dated corroboration only.
- Technical support **partial** (SP-01/02/03 open). Economic viability **not verifiable** from source, reported separately.

## Renewal verification

Renewed 2026-11-30 by direct source reads only. No runtime provider, fixed-seed dispatcher probe, `bun test`, or full suite was run. Exact reads used: symbol-name greps across `src/farmbench/**/*.ts` for `isApprovedSeedSku`, `seedSkuGateMet`, `SAVED_TRAIT_SEED_FINE_CENTS`, `postStewardshipFine`, `plantingBlocked`; targeted file reads of the handler/engine sites named in [findings-and-fixes.md](findings-and-fixes.md); registry provider-visibility via `src/farmbench/tools/registry.ts#TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`; read `lat.md/remediation-state.md`, root `README.md` and `CHANGELOG.md` as committed-artifact context. All renewed status claims are source-verified; runtime behavior is not re-probed.
