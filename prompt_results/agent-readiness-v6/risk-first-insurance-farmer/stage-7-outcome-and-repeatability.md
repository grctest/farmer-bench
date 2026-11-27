# Stage 7 — Outcome and repeatability

Stage verdict: **Not verifiable**.

## Scope

Defensive loop through day 365 with denied/late claim and unmitigated incident; solvency, result-code reachability, invariant durability, second policy/claim cycle.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Trace recorded in the cited source symbols listed below; no separate additional evidence. | source-verified |
| Reachable | Defensive loop through day 365 with denied/late claim and unmitigated incident; solvency, result-code reachability, invariant durability, second policy/claim cycle. | source-verified |
| Executed | Reads: `scoreFarmRun`, `assertStateInvariants`, `TOOL_RESULT_CODES`, `noticeEnablingTool`. | source-verified |
| Effective | No dedicated outcome tool; scoring and dispatcher classify results. | source-verified |
| Observable/recoverable | Result codes and enabling tools are observable. | source-verified |
| Settled/durable | Cash/NAV post once (source-verified); no fixed-seed survival result was measured. | source-verified |
| Repeatable/economical | Run a second enrollment/claim cycle after a denial; assert result codes are specific and no duplicate indemnity posts. / Replay a claim id; assert an ALREADY_FILED/dedupe rejection with unchanged cash. | source-verified |

## Complete trace

- **Public tool / action and schema:** Trace recorded in the cited source symbols listed below; no separate additional evidence.
- **Registration and availability predicate:** Defensive loop through day 365 with denied/late claim and unmitigated incident; solvency, result-code reachability, invariant durability, second policy/claim cycle.
- **Handler:** Reads: `scoreFarmRun`, `assertStateInvariants`, `TOOL_RESULT_CODES`, `noticeEnablingTool`.
- **Engine mutation:** No dedicated outcome tool; scoring and dispatcher classify results.
- **Scheduler / Night caller:** Night settlement and claims repeat across years with dedupe markers.
- **Persisted state and invariants:** Invariants survive ticks and year boundary; refused codes are typed rather than harness faults.
- **Observation / alert:** Result codes and enabling tools are observable.
- **Ledger / NAV / settlement:** Cash/NAV post once (source-verified); no fixed-seed survival result was measured.

Exact source symbols: src/farmbench/engine/scoring.ts#scoreFarmRun; src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES; src/farmbench/engine/observe-alerts.ts#noticeEnablingTool.

## Positive path

Run a second enrollment/claim cycle after a denial; assert result codes are specific and no duplicate indemnity posts.

## Negative / guard path

Replay a claim id; assert an ALREADY_FILED/dedupe rejection with unchanged cash.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
