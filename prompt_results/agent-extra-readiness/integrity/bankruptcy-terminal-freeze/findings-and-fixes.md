# Findings and fixes - bankruptcy terminal freeze

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

Summary: **1 Medium, 2 Low** (F13-3 is a verification caveat, not a code defect).

---

## F13-1 - Paid `get_*` mutation bypasses the bankruptcy freeze

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked`; `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (`get_advice`, `readOnly:false` at `:243`)
- **Live-caller chain**: `dispatcher.invokeToolCore` (`src/farmbench/runner/dispatcher.ts:1196`) -> `isTerminatedCallBlocked('get_advice')` -> returns `false` because the name starts with `get_` -> `availableToolsForSession` (`:1208`) -> `availableToolsForState` (`src/farmbench/tools/registry.ts:747`, no bankruptcy short-circuit) -> handler posts `professional_fees`/`cash` (`src/farmbench/tools/registry/info-advice.ts:626-645`) and charges owner hours (`:681-690`).
- **Why**: after bankruptcy the simulation tick is frozen (`src/farmbench/engine/facade.ts:340`), but the dispatcher's freeze is name-based, not capability-based. The registry already records `readOnly:false` precisely so a paid `get_*` is not treated as a read (`src/farmbench/tools/registry-types.ts:125-129`). A batch that bankrupts the run on one call can still settle a paid advice read on the next call, moving cash, the ledger and owner hours after termination.
- **Exact fix**: in `isTerminatedCallBlocked`, resolve the tool and return `!isReadOnlyTool(tool)` for any name other than `reflect` (fallback to the prefix test only for unknown tools). Mirror the same rule in `availableTools`.
- **Regression scenario (positive)**: with a state whose `finance.defaultedLoanId` is set, dispatch `get_advice({source:'<paid source>'})` and assert the envelope code is `BANKRUPT` and `state.ledger`/`finance.cashCents` are unchanged.
- **Regression scenario (negative)**: dispatch `get_observation` and `reflect` on the same state and assert both succeed, proving reads and reflect are still admitted.

---

## F13-2 - Advertised tool list disagrees with the terminated-run guard

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/runner/dispatcher.ts#availableTools` (`:1611-1615`)
- **Live-caller chain**: provider prompt builds the available-tool list from `availableTools` -> returns `[]` when bankrupt -> while `isTerminatedCallBlocked` still admits `reflect` and `get_*` (`src/farmbench/runner/invoke-guards.ts:18`).
- **Why**: the agent is told nothing is available after bankruptcy even though `reflect` and the read-only audit tools are callable. An agent that trusts the advertised list stops reflecting/reading; an agent that tries anyway succeeds. The two surfaces disagree about the same terminal state.
- **Exact fix**: when bankrupt, return `['reflect', ...registeredReadOnlyToolNames()]` (the same set the guard admits) instead of `[]`.
- **Regression scenario (positive)**: in a bankrupt session, assert `availableTools(session)` contains `reflect` and `get_observation` and does not contain `end_day`.
- **Regression scenario (negative)**: in a solvent session, assert the list is unchanged from today's phase-filtered output (no accidental widening).
- **Related nit**: `get_insolvency_status` reports holding `navCents` while the observation reports forced `finance.navCents` for the same bankrupt state; align if desired.

---

## F13-3 - Fixed-seed dispatcher probe not executed

- **Severity**: Low (verification caveat)
- **Evidence class**: historical/none
- **File/symbol**: n/a
- **Why**: the brief forbids running `bun test`, the check chain, a provider or the lat CLI, so the seed-42 bankruptcy year could not be replayed. All conclusions above rest on source and committed unit specs.
- **Exact fix**: when a provider is authorized, replay seed 42 to bankruptcy and record the dispatcher envelopes for `get_advice`, `end_day`, `get_observation` and `reflect` into `verification.md`.
- **Regression scenario**: n/a (evidence task).
