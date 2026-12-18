# Verification and limits — co-op capital call and default

## Audit basis

- Prompt: `prompts/plan-prompt/finance-13-coop-capital-call-and-default.md`, executed as a source-verified audit of the **current** codebase.
- Snapshot: working tree at git `4c62961e3`. The following audited files carry uncommitted edits and were read as-is: `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/finance/obligations-night.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/tools/registry/finance.ts`, `lat.md/finance.md`. Prior report (`04d291f4c`) was used only as a historical lead for the "Resolved since prior audit" section.
- Persona record: seed `1` (fixed mode), ruleset `realism_v1` with difficulty `standard` and perturbation `baseline`, standard opening with `join_coop` (one 100,000-cent share) before day 30, horizon 365 days × 4 phases.

## Checked (all **source-verified**)

- Design docs: `README.md`, `CHANGELOG.md`, and the non-test `lat.md/*.md` set, focusing on `community-welfare.md#Cooperatives`, `finance.md#Credit and debt` / `#Night settlement`, `marketing-channels.md#Forward contracts and collections`, `finance-night.md`, plus `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `simulation.md`, `cli-and-operations.md`. No `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` or `deferred/` content was used to establish status.
- Engine authority: `coop.ts` (`COOP_CAPITAL_CALL_PCT`, `COOP_CAPITAL_CALL_ISSUE_DAY`, `COOP_CAPITAL_CALL_NOTICE_DAYS`, `COOP_CALL_DEFERRAL_CAP`, `COOP_CALL_DEFAULT_EQUITY_PCT`, `COOP_CALL_DEFAULT_STANDING_PENALTY`, `COOP_CALL_DEFERRALS_KEY_PREFIX`, `capitalCallCents`, `coopCallDeferrals`); `coop-system.ts` (`coopCapitalCallTerms`, `scheduleEngineCoopCapitalCall`, `scheduleEngineCoopFailure`, `coopCallDebtKey`, `applyCoopCallDefault`, `consolidateLegacyCoopCallDebt`, `outstandingCoopCallDebtCents`, `settleDefaultedCoopCallPayables`, `settleOverdueCoopCalls`, `coopDefaultExposure`, `settleDueCoopCapitalCalls`, `writeDownCoopFailure`).
- Night wiring: `finance-system.ts#createFinanceSystem` (night-only gate, fixed pass order) and `finance/lending-night.ts#settlementSweepsNight` lines 113–119 (schedule → due settle → overdue default → failure schedule → write-down); `finance/obligations-night.ts#upcomingObligationItems` includes `coop_capital_call` in the payable wall and adds defaulted-call payables.
- Public surface: `tools/registry/finance.ts` (`join_coop`, `get_coop_equity`, `coop_capital_call`, `schedule_coop_capital_call`, `record_coop_failure`, `leave_coop`, `pay_coop_call`, `get_upcoming_obligations`), `registry/schema-extras.ts#schemaWithExtraArgs`, `tools/input-schema-fallbacks.json`, `tools/tool-codes.ts` (`CALL_ALREADY_SCHEDULED`, `NO_OUTSTANDING_CALL`, `DEFERRAL_CAP_REACHED`, `COOP_CALL_PAID`), `tools/registry/community.ts` (co-op tool entries).
- Observation/scoring/invariants: `observe.ts#buildObservation` coop block (lines 4527–4582), `observe-alerts.ts#NOTICE_TOOL_BY_CODE` (lines 4453–4455), `observe-views.ts` notice surfacing (lines 5184–5205), `state/invariants.ts` coop block (lines 278–366), `scoring.ts#outstandingObligationsCents` (line 1559) and coop NAV pricer (lines 304–305).

## Not run

- No `bun test`, `npm test`, check chain, CI gate, model provider or live LLM call.
- No fixed-seed dispatcher probe: not authorized by the operator. **Runtime behavior was not re-probed.** All stage verdicts rest on static file/symbol evidence; no claim asserts that a dispatcher path was observed to succeed. Committed artifacts and dated reports are not treated as proof of today's behavior.
- No source, test, catalog, config or `lat.md` file was modified. Only the eight report files in `prompt_results/entity-readiness/finance/coop-capital-call/` were written.

## Evidence classes

| Class | Used for |
|---|---|
| source-verified | All eight report files: stage traces, evidence matrices, findings F-01–F-04 and the "Resolved since prior audit" cross-checks |
| committed-artifact | none relied on |
| runtime-probed | none |
| historical | Prior report IDs COOP-A/B/C and COOP-01/02/03/05; cross-checked, not re-reported as open |

## Confidence

- High on F-01: `observe.ts` line 4547 literally selects `schedule_coop_capital_call` when `dueCall` is true, and `registry/finance.ts` line 2449 returns `CALL_ALREADY_SCHEDULED` for that call.
- High on F-02: `pay_coop_call` reads only the write-down balance and `settleDefaultedCoopCallPayables` posts no cash leg; the arithmetic (500 vs 4,500 cents on one share) follows directly from `COOP_CALL_DEFAULT_EQUITY_PCT` and `COOP_CAPITAL_CALL_PCT`.
- High on resolved COOP-A/B/C: current diff and source show the payable posting, shared debt key and write-down-bounded restoration.
- Medium on F-04: documentation/source mismatch is unambiguous but is a doc fix only.

## Scope guardrails observed

Co-op deliveries and patronage were consulted only where they create equity that sizes the call (`join_coop`, patronage equity, `coop_equity` invariant). Hired labour and contractor settlement code in `coop-system.ts` was not audited as a management simulation. The advisory `coopFailureLossCents` figure was checked and left as advisory, consistent with the prompt's instruction that an advisory-only leg should be documented rather than promoted to NAV.
