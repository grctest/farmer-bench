# 121 Verification

Method: read-only audit. No bash/shell, tests, lint, typecheck, `lat check`, scripts
or providers were run (operator hard constraint; overrides AGENTS.md post-task steps
for this audit; source/tests/catalogs/lat.md untouched). Runtime **not re-probed**;
seed-7 trigger day not observed. Claims source-verified unless labelled historical.

## §1 documents read
`README.md`, `CHANGELOG.md`, focus files in full: `lat.md/information-programs.md`
(#Insolvency and support, #Programs, #Final program readout), `lat.md/finance.md`
(#Obligations, tax, and bankruptcy; #Ledger; #Night settlement; #Credit and debt),
`lat.md/scoring.md` (terminal settlement / NAV basis), plus
`lat.md/enterprise-economics.md`, `lat.md/events-markets.md`,
`lat.md/community-welfare.md`, `lat.md/machinery-labor.md`. §1-listed map files
`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`,
`navigation.md` do not exist under `lat.md/` (glob-verified); `lat_locate` returned
no matches for §1 headings, direct reads used. Full `lat.md/*.md` inventory (58
files) by glob per §1.

## Trace chain verified
`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
`availableToolsForState` → `get_insolvency_status` handler
(`tools/registry/finance.ts:1495`) → `scoring.ts#bankruptcyReason` /
`#terminalSettlementPayout` → `fsa.ts#insolvencyRecovery/#liquidationPriority/#debtDischarge`
→ harness `season/attempt.ts#terminalSettlementPosting` (sole executing caller,
`:554`) → manifest only (no ledger/state write) → freeze guards
(`runner/dispatcher.ts:1286,:1768`, `runner/invoke-guards.ts:18`) →
`state/invariants.ts#assertStateInvariants` (`:118`).

## Symbol / caller checks (grep over `src/`)
- `insolvencyRecovery`: callers `scoring.ts#terminalSettlementPayout` only (plus
  exports/tests) — live in advisory+harness paths, no tool (FSA-01).
- `liquidationPriority`, `debtDischarge`: called only inside `fsa.ts` recovery walk.
- `terminalSettlementPayout`: defined `scoring.ts:1435` (prompt §4's
  `obligations-night.ts` location is stale — no such symbol there); callers
  `get_insolvency_status` and `terminalSettlementPosting`.
- `terminalSettlementPosting`: sole caller `attempt.ts:554` (harness, not registry).
- `bankruptcyReason`/`isBankrupt`: dispatcher, phase-advance, scoring, status tool —
  freeze live. No writer clears debt to `remainingDebtCents` (FSA-02).

## Not verified
Runtime freeze behaviour in a live session, identical-hash replay, and the concrete
seed-7 insolvency day/reason — all marked not re-probed.
