# Verification

## Scope constraints honored

- No tests, test harnesses, CI/check chain, `bun test` or `npm test` were run (operator
  constraint).
- No live model provider / LLM API was invoked.
- No source, test, catalog, config or `lat.md/` file was modified. Only the eight report
  markdown files in `prompt_results/agent-readiness-v6/fsa-insolvency-recovery-farmer/`
  were written.
- No fixed-seed dispatcher probe was run (operator authorization absent). **Dispatcher and
  availability behavior was not re-probed**; every claim about exposure/availability and
  the terminal freeze is static file/symbol evidence, labeled **source-verified**.
- Design inputs read: all non-test Markdown directly under `lat.md/` used as needed
  (focus: `information-programs.md#Insolvency and support`, `finance.md#Obligations, tax,
  and bankruptcy` and `#Ledger`, `scoring.md#NAV and outcomes`, plus implementation maps
  `tool-catalog.md`, `tool-plumbing.md`, `tools.md`), root `README.md`, `CHANGELOG.md`.
  `lat.md/tests/**` and `lat.md/.cache/**` were excluded. `plans/` and `deferred/` were
  not consulted for current status.

## Helpers and callers (source-verified search results)

| Symbol (exact owner) | Definition | Live callers found | Evidence class |
|---|---|---|---|
| `src/farmbench/engine/fsa.ts#insolvencyRecovery` | fsa.ts 257 | `scoring.ts#terminalSettlementPayout` (1719); transitively `finance.ts#get_insolvency_status` (1789) and `season/attempt.ts#terminalSettlementPosting` (206→636) | source-verified |
| `src/farmbench/engine/fsa.ts#liquidationPriority` | fsa.ts 212 | `fsa.ts#insolvencyRecovery` (269) | source-verified |
| `src/farmbench/engine/fsa.ts#debtDischarge` | fsa.ts 227 | `fsa.ts#insolvencyRecovery` (275) | source-verified |
| `src/farmbench/engine/fsa.ts#isInsolvent` | fsa.ts 189 | `fsa.ts#insolvencyRecovery` (263) | source-verified |
| `src/farmbench/engine/scoring.ts#terminalSettlementPayout` | scoring.ts 1702 | `finance.ts#get_insolvency_status` (1789), `season/attempt.ts#terminalSettlementPosting` (206) | source-verified |
| `src/farmbench/engine/scoring.ts#bankruptcyReason` | scoring.ts 1788 | `scoring.ts#isBankrupt` (1042), `#forcedWindowDeadline` (1834), `finance.ts#get_insolvency_status` (1786), `runner/dispatcher.ts` (1285), `runner/dispatcher-scripted.ts`, `runner/scripted-day-loop.ts`, `runner/lifecycle-drivers.ts`, `runner/personas.ts`, `runner/scripted.ts`, `_elysia/app/src/sessions/observation.ts` (1782) | source-verified |
| `src/farmbench/season/attempt.ts#terminalSettlementPosting` | attempt.ts 197 | only `attempt.ts:636` inside `executeAttempt` | source-verified |
| `src/farmbench/engine/programs.ts#fsaElectionDayFor` | programs.ts 146 | `fsa.ts#fsaPaymentReadout` (87), `programs.ts#postFsaArcPlc` region (1070), `tools/registry/programs.ts` (1231) | source-verified |
| `src/farmbench/engine/credit.ts#emergencyMicroDistressReason` | credit.ts 268 | `credit.ts#applyOverdraftDistress` region (214), `tools/registry/finance.ts#request_emergency_micro` (584) | source-verified |
| `src/farmbench/engine/finance/lending-night.ts#covenantsNight` | lending-night.ts 149 | `finance-system.ts#createFinanceSystem` (192) — last Night pass | source-verified |
| `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` | obligations-night.ts 66 | `get_upcoming_obligations`/`project_cash_flow` observation path (`lat.md/finance.md` 63) | source-verified |
| `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked` | invoke-guards.ts 17 | `dispatcher.ts` (1286, 1724) | source-verified |
| `src/farmbench/tools/registry.ts#providerVisibleTools` / `#exportToolSchemas` / `#availableToolsForState` | registry.ts 968 / 1157 / 1054 | `providers/prompt.ts` (1076), `validity/*`, `dispatcher.ts:545/1298` | source-verified |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | invariants.ts | finance default/failure checks at 1291–1328, counters at 1551–1556 | source-verified |

**No dead helper among the four named symbols.** Every one has a live caller chain. The
only missing link is an **agent-invocable mutation** at the end of the chain (FSA-01).

## What was checked

1. **Registration & schema** — `financeToolEntries` order 36.5 `get_insolvency_status`
   (`finance.ts:1775–1821`), `phase:'*'`, `readOnly:true`; admitted by
   `registry.ts#isAgentAdmitted`/`#providerVisibleTools` (962–969); exported with a closed
   no-arg input schema by `#exportToolSchemas` (1178–1185). `availableToolsForState`
   (1054–1078) applies phase/`available`/`prerequisite` filters — none exclude this tool.
2. **Dispatch guards** — ordered chain in `invoke-guards.ts:3–7`; `BANKRUPT` guard at
   `dispatcher.ts:1285–1295` precedes phase/limit/validation gates (1297–1369); post-term
   available-tool filter at 1723–1724; `normalizeToolArgKeys` + `validateToolArgs` at
   1361–1362; idempotency cache at 950.
3. **Trigger** — `bankruptcyReason` returns fixed-order reasons (loan_default,
   payment_failure_cascade, insolvent ≥ 3 negative-NAV days, persistent_negative_cash
   ≥ 5 days below −200,000c with debt ≥ operating line); counters advanced by
   `covenantsNight` (`lending-night.ts:176–187`), called last in `finance-system.ts:192`.
   `isInsolvent` and `emergencyMicroDistressReason` reject caller-fabricated distress.
4. **Priority** — asset-class order 1..5, unknown → 99 (`fsa.ts#liquidationPriority`);
   recovery map built from forced-liquidation NAV buckets (`scoring.ts:1722–1738`); order
   disclosed read-only (`finance.ts:1811`).
5. **Recovery** — single `insolvencyRecovery` pass (`fsa.ts:268–278`), `debtDischarge`
   never negative (237–241); `payoutCents` clamped to residual assets (`scoring.ts:1746`).
6. **Discharge / settlement** — `terminalSettlementPosting` returns balanced
   `{cash debit, capital_gains credit}` entries (`attempt.ts:213–223`) but no
   `postLedgerEntry` consumes them; only caller is `attempt.ts:636`; harness-only.
7. **Freeze** — `isTerminatedCallBlocked` allows `reflect`, `readOnly:true` and `get_`
   tools; all other tools (including this strategy's borrowing/repayment tools) get
   `BANKRUPT`. No post-term economic mutation path found.
8. **Invariants** — defaulted loan, failure record and non-negative counters
   (`invariants.ts:1291–1328, 1551–1556`); ledger balance guard in
   `ledger.ts#postLedgerEntry`/`#assertLedgerBalanced`.

## Evidence-class summary

- **source-verified:** all stage traces, all helper/caller relationships, schema,
  availability and freeze behavior above.
- **committed-artifact:** `docs/reference/scripted-year-baseline.json` — 3 attempts on
  seeds 1/2/3, all `completed`/`profitable:false`, `driver: scripted_farm_year`,
  `days: 365`, `ruleset: standard`, `scenarioSeed: 1`. Used only to show that no committed
  artifact supplies a bankruptcy day; not treated as proof of current behavior.
- **historical:** prior reports elsewhere in `prompt_results/` were not consulted for
  current status; the prompt's post-remediation notes are leads re-verified in source.
- **runtime-probed:** none. No dispatcher probe was run, so source-derived arithmetic
  proves no double-recovery and the freeze guard exists in code, but it does **not** prove
  that any dispatcher path posts a terminal settlement — which is exactly FSA-01.

## Verification items that remain open by design

- Exact insolvency **day** for the persona's seed is not runtime-probed; the condition
  (third consecutive negative-NAV Night close) is source-verified.
- No runtime confirmation that replay of a terminal settlement yields identical hashes;
  the computation is pure, but no dispatcher path was executed.
