# Findings and fixes - bankruptcy terminal freeze

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

Summary: **1 Medium, 2 Low** (F13-3 is a verification caveat, not a code defect).

---

## F13-1 - Paid `get_*` mutation bypasses the bankruptcy freeze

- **Severity**: Medium
- **Evidence class**: source-verified
- **Re-verified**: `src/farmbench/runner/invoke-guards.ts:18-20` (name-prefix predicate), `src/farmbench/tools/registry/info-advice.ts:243` (`readOnly:false`), `:626-645` (ledger posting), `:681-690` (owner hours), `src/farmbench/runner/dispatcher.ts:1196-1212` (guard then availability check), `src/farmbench/tools/registry.ts:747-771` (no bankruptcy short-circuit) - source-verified in the enhancement pass.
- **File/symbol**: `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked`; `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (`get_advice`, `readOnly:false` at `:243`)
- **Live-caller chain**: `dispatcher.invokeToolCore` (`src/farmbench/runner/dispatcher.ts:1196`) -> `isTerminatedCallBlocked('get_advice')` -> returns `false` because the name starts with `get_` -> `availableToolsForSession` (`:1208`) -> `availableToolsForState` (`src/farmbench/tools/registry.ts:747`, no bankruptcy short-circuit) -> handler posts `professional_fees`/`cash` (`src/farmbench/tools/registry/info-advice.ts:626-645`) and charges owner hours (`:681-690`).
- **Why**: after bankruptcy the simulation tick is frozen (`src/farmbench/engine/facade.ts:340`), but the dispatcher's freeze is name-based, not capability-based. The registry already records `readOnly:false` precisely so a paid `get_*` is not treated as a read (`src/farmbench/tools/registry-types.ts:125-129`). A batch that bankrupts the run on one call can still settle a paid advice read on the next call, moving cash, the ledger and owner hours after termination.
- **Exact fix**: in `isTerminatedCallBlocked`, resolve the tool and return `!isReadOnlyTool(tool)` for any name other than `reflect` (fallback to the prefix test only for unknown tools). Mirror the same rule in `availableTools`.
- **Regression scenario (positive)**: with a state whose `finance.defaultedLoanId` is set, dispatch `get_advice({source:'<paid source>'})` and assert the envelope code is `BANKRUPT` and `state.ledger`/`finance.cashCents` are unchanged.
- **Regression scenario (negative)**: dispatch `get_observation` and `reflect` on the same state and assert both succeed, proving reads and reflect are still admitted.
- **Fix assessment (enhancement pass)**: Valid as written. `findTool` already exists (`src/farmbench/tools/registry.ts:694`) and `isReadOnlyTool` is the canonical predicate (`src/farmbench/tools/registry-types.ts:128-131`), so the guard can resolve the definition without a new lookup. Keep the function shared by both entry points (dispatcher and scripted runner both execute through `invokeToolCore`), and coordinate with F13-2 so the guard and `availableTools` use the same predicate rather than two copies.

---

## F13-2 - Advertised tool list disagrees with the terminated-run guard

- **Severity**: Low
- **Evidence class**: source-verified
- **Re-verified**: `src/farmbench/runner/dispatcher.ts:1612-1615` returns `[]` when `isBankrupt`; the guard at `src/farmbench/runner/invoke-guards.ts:18-20` admits `reflect` and every `get_*`; `get_insolvency_status` still reports holding NAV (`src/farmbench/tools/registry/finance.ts:1522-1527`) while the observation reports the forced basis (`src/farmbench/engine/observe.ts:3271-3273`) - source-verified in the enhancement pass.
- **File/symbol**: `src/farmbench/runner/dispatcher.ts#availableTools` (`:1611-1615`)
- **Live-caller chain**: provider prompt builds the available-tool list from `availableTools` -> returns `[]` when bankrupt -> while `isTerminatedCallBlocked` still admits `reflect` and `get_*` (`src/farmbench/runner/invoke-guards.ts:18`).
- **Why**: the agent is told nothing is available after bankruptcy even though `reflect` and the read-only audit tools are callable. An agent that trusts the advertised list stops reflecting/reading; an agent that tries anyway succeeds. The two surfaces disagree about the same terminal state.
- **Exact fix**: when bankrupt, return `['reflect', ...registeredReadOnlyToolNames()]` (the same set the guard admits) instead of `[]`.
- **Regression scenario (positive)**: in a bankrupt session, assert `availableTools(session)` contains `reflect` and `get_observation` and does not contain `end_day`.
- **Regression scenario (negative)**: in a solvent session, assert the list is unchanged from today's phase-filtered output (no accidental widening).
- **Improved fix (enhancement pass)**: The `registeredReadOnlyToolNames()` helper named in the original fix does not exist. Build the list from the live registry instead, e.g. `['reflect', ...availableToolsForSession(session).filter(isReadOnlyTool).map((tool) => tool.name)]` using `isReadOnlyTool` (`src/farmbench/tools/registry-types.ts:128-131`), so the advertised set matches the F13-1 guard exactly. **Regression to coordinate**: `providers/session.ts:553` and `:1115` use `availableTools(session).length === 0` as their bankruptcy exit. Returning a non-empty list after bankruptcy would remove that exit and the provider loop would keep entering rounds (every call then rejected `BANKRUPT`). Change those two call sites to test `isBankrupt(session.run.state)` directly in the same commit. Other consumers (`providers/prompt.ts:327,642,1061`, `runner/dispatcher.ts:711`, `runner/play.ts:128`) simply advertise the wider, correct set.
- **Related nit**: `get_insolvency_status` reports holding `navCents` while the observation reports forced `finance.navCents` for the same bankrupt state; align if desired.

---

## F13-3 - Fixed-seed dispatcher probe not executed

- **Severity**: Low (verification caveat)
- **Evidence class**: historical/none
- **File/symbol**: n/a
- **Why**: the brief forbids running `bun test`, the check chain, a provider or the lat CLI, so the seed-42 bankruptcy year could not be replayed. All conclusions above rest on source and committed unit specs.
- **Exact fix**: when a provider is authorized, replay seed 42 to bankruptcy and record the dispatcher envelopes for `get_advice`, `end_day`, `get_observation` and `reflect` into `verification.md`.
- **Regression scenario**: n/a (evidence task).
- **Re-verified (enhancement pass)**: still open. No `bun test`, dispatcher probe, provider or lat CLI was authorized in this pass, so the seed-42 year remains unmeasured. Runtime not re-probed.

---

## New findings (enhancement pass)

None. Re-reading the terminal guard, its two entry points, the provider bankruptcy exits and the snapshot/scoring basis rules found no additional defect that met the source-verified evidence standard.

---

## Enhancement pass summary

| Finding | Original | Disposition | Notes |
| --- | --- | --- | --- |
| F13-1 paid `get_*` bypass | Medium | Confirmed | Same predicate and paid handler at the cited lines; fix valid as written. |
| F13-2 advertised-vs-guard mismatch | Low | Confirmed | `availableTools` still returns `[]`; fix improved (nonexistent helper, provider-loop regression). |
| F13-3 probe not run | Low (caveat) | Confirmed | Runtime not re-probed. |

Counts: confirmed 3, corrected 0, invalidated 0, new 0. Overall verdict unchanged (**Partially functional**).

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F13-1 paid `get_*` mutation bypasses the bankruptcy freeze | Medium | OPEN | `runner/invoke-guards.ts:18-19` still decides on the name prefix; `tools/registry/info-advice.ts:243` keeps `get_advice` `readOnly:false`; `lat.md/runner-internals.md:29` only promises `get_*` reads. No register fix covers it. |
| F13-2 advertised tool list disagrees with the terminated-run guard | Low | BY-DESIGN | `runner/dispatcher.ts:1627-1631` documents "none after bankruptcy" and `providers/session.ts:598,1172` use the empty list as the bankruptcy exit; the guard exemptions (`runner/invoke-guards.ts:13-19`) serve direct/audit callers. |
| F13-3 fixed-seed dispatcher probe not executed | Low | NEEDS-RUNTIME | Requires an authorized seed-42 dispatcher/provider replay; source alone cannot measure the freeze over a full season. |
<!-- closure-pass:end -->
