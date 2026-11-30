# Verification — FSA insolvency-recovery farmer

Re-run 2026-11-28; current source commit `b170effbbb0f7473ba89e2949e8633039fece41e`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/information-programs.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, root `README.md`, root `CHANGELOG.md`.

## Source modules read or symbol-inspected (source-verified)

`tools/registry.ts#TOOL_REGISTRY/#availableToolsForState/#providerVisibleTools/#exportToolSchemas`; `runner/tool-validation.ts#validateToolArgs`; `tools/registry-types.ts#normalizeToolArgKeys`; `runner/dispatcher.ts#invokeTool`, `:1218`, `:1672`; `engine/fsa.ts#isInsolvent`, `#liquidationPriority:177`, `#debtDischarge:192`, `#insolvencyRecovery:222`, `#fsaPaymentReadout:58`; `engine/scoring.ts#isBankrupt:766`, `#terminalSettlementPayout:1336`, `:1353`, `#bankruptcyReason:1422`; `season/attempt.ts#terminalSettlementPosting:158`; `tools/registry/finance.ts:1244`, `:1259`; `tools/registry/observe.ts:1312`; `engine/state/invariants.ts`; `engine/finance/obligations-night.ts`.

## Method

Traced `TOOL_REGISTRY` → provider schemas → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → Night/season harness → observation → ledger/NAV → invariants with direct reads. Confirmed FSA-01 by grepping every reference to the four terminal symbols across `src/farmbench/tools/` (none) and comparing with the single harness caller in `season/attempt.ts`.

## Evidence classes used

- **source-verified** for every trace and the FSA-01 status.
- **committed-artifact** for design docs and root README/CHANGELOG.
- **historical** for older audit folders used only as leads.
- No **runtime-probed** evidence: no dispatcher probe, test, check chain, script, CLI run or live provider was executed.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; the exact insolvency trigger day for the recorded seed is not runtime-probed.
- FSA-01 needs an authorized probe before closure.

## Caveat

Source snapshot only. Other agents may edit source in parallel; no source, test, config, catalog, golden artifact or `lat.md/` file was modified.

## Renewal verification

Renewed 2026-11-30 by direct source reads only. No runtime provider, fixed-seed dispatcher probe, `bun test`, or full suite was run. Exact reads used: symbol-name greps across `src/farmbench/**/*.ts` for `insolvencyRecovery`, `liquidationPriority`, `debtDischarge`, `terminalSettlementPayout`, `get_insolvency_status`, `terminalSettlementPosting`; targeted file reads of the handler/engine sites named in [findings-and-fixes.md](findings-and-fixes.md); registry provider-visibility via `src/farmbench/tools/registry.ts#TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`; read `lat.md/remediation-state.md`, root `README.md` and `CHANGELOG.md` as committed-artifact context. All renewed status claims are source-verified; runtime behavior is not re-probed.
