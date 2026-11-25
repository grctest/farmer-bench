# Verification — certified-organic + ecosystem-services farmer

## Documents read

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/compliance-trade.md`, `lat.md/enterprise-economics.md`, `lat.md/marketing-channels.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`
- Root `README.md`, `CHANGELOG.md`, `agent-readiness-v6/README.md`
- `prompts/09-certified-organic-ecosystem-farmer.md` (full)

## Source modules read or symbol-inspected

`src/farmbench/tools/registry.ts`, `src/farmbench/tools/registry-types.ts`, `src/farmbench/runner/tool-validation.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/tool-codes.ts`, `src/farmbench/engine/certifications.ts`, `src/farmbench/engine/operations-log.ts`, `src/farmbench/engine/verification.ts`, `src/farmbench/engine/commands.ts`, `src/farmbench/engine/ecosystem-markets.ts`, `src/farmbench/engine/programs.ts`, `src/farmbench/engine/market-sale-paths.ts`, `src/farmbench/engine/markets.ts`, `src/farmbench/tools/registry/certification.ts`, `src/farmbench/tools/registry/records.ts`, `src/farmbench/tools/registry/scheduler.ts`, `src/farmbench/tools/registry/advanced-systems.ts`, `src/farmbench/tools/registry/programs.ts`, `src/farmbench/tools/registry/market-channels.ts`, `src/farmbench/tools/registry/markets-specialty.ts`, `src/farmbench/tools/registry/markets-tool-sell-spot.ts`, `src/farmbench/engine/finance/lending-night.ts`, `src/farmbench/engine/finance/transfers-night.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/state/invariants-extra.ts`.

All 256 source-symbol references in current source files under src/ across the eight assigned prompts were mechanically checked to resolve to a declaration in the current tree; every cited path/symbol in this audit was re-checked by direct read or targeted source search.

## Evidence classes used

- **source-verified**: current-source registry entries, handlers, engine mutations, Night composition, invariants, and ledger/NAV sites.
- **committed-artifact**: current `lat.md/` docs, root `README.md`, and `CHANGELOG.md`.
- No **runtime-probed** evidence: no `bun test`, full check chain, CLI commands, scripts, runtime/dispatcher probes, or live model providers were run.

## Caveat

This is a source snapshot. A separate parallel session is editing source under a consolidated A1–A16 remediation plan; no change was assumed landed and no source was edited by this audit. A finding mapped to an A-action may already be closed after this snapshot; re-check live source before acting on it.

## Unresolved checks

- Runtime availability of all named tools through `providerVisibleTools`/`exportToolSchemas` and `invokeTool` (source-only inference only).
- Any fixed-seed 365-day dispatcher run, persona-pure margin, second-cycle behavior across a year boundary, and terminal-state/harness-fault checks.
- Whether the four-item opportunity slice surfaces newly active compliance domains under prompt truncation.
- Whether the concurrent remediation changed any cited symbol owner after this snapshot.
