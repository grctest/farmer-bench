# Verification — records-logbook farmer

## Method

Read the assigned prompt in full; read the non-test `lat.md/` implementation-map and focus docs plus root `README.md`/`CHANGELOG.md`; traced current `src/` from tool registration through schema fallback, dispatcher, handlers, engine helpers, Night settlement, observation, ledger/scoring and invariants. Prior audit reports were not used as authority; prior claims about dead backfill helpers were re-derived and found fixed.

## Read list (exact paths)

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/tool-catalog.md`, `lat.md/compliance-trade.md`, `lat.md/information-programs.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`
- `src/farmbench/engine/operations-log.ts` (full), `engine/commands.ts`, `engine/verification.ts`, `engine/chain-audit.ts`, `engine/lifecycle-chains.ts`, `engine/letters.ts`, `engine/compliance.ts`, `engine/compliance-system.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/observe.ts`, `engine/observe-views.ts`, `engine/finance/lending-night.ts`, `engine/scheduler/index.ts`
- `src/farmbench/tools/registry.ts`, `tools/input-schema-fallbacks.ts` + generated JSON, `tools/registry/records.ts`, `compliance.ts`, `scheduler.ts`, `foundation.ts`, `letters.ts`, `programs.ts`
- `src/farmbench/runner/dispatcher.ts`, `runner/tool-validation.ts`, `tools/registry-types.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`

## Evidence labels and limitations

- **source-verified**: all cited lines/symbols read in the current tree, including live callers (`scheduler/index.ts:2077`, `tools/registry/scheduler.ts:1016`, `records.ts:40,69,71`).
- **committed-artifact**: published reference is dated scripted-driver evidence only.
- **historical**: prior audit IDs are not evidence of current status.
- **runtime-probed**: none. No `bun test`, check chain, CLI, script, dispatcher probe or provider was run.
- No seed, rulesetId or opening scenario was executed; horizon is the nominal 365-day standard season.
- Concurrent edits to the working tree produced transient `Input/output error` on some reads; every affected file was retried and re-read before inclusion. Negative caller claims were cross-checked with full-tree scans.
