# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that required actions dispatched real tools, or is the mechanic cosmetic?

## Intended contract (docs)

`lat.md/validity-evidence.md` and `lat.md/design-decisions.md#Evidence over claims` require publication to cite collected artifacts rather than prose assertions. Applied to this lens: a claim that "letter triage dispatches tools" must be visible as dispatched flags, downstream state mutations, and settlement entries in a `--seed 1` run. `lat.md/agent-readiness.md#Agent readiness audits` warns that "an advisory-only record" is a finding, not a passing result.

## What works

- Letters do arrive deterministically and are observable in a run. The seed-1 `receive` probe produced stable ids `LETTER-0-1-0..4` with the `mail.arrival` stream; the seam survives invariant checks across the tick (`assertLettersState` at `invariants.ts:109`).
- Routing actions are recorded and the year completes. The full-year probe reached tick 1460 (year 1, day 1) with `letterCount:5` and `routedCount:4`; the run did not crash and finance remained valid (`cashCents:4590845`).
- The `dispatched` field exists and is set correctly when a dispatcher is injected (probe `injectedDispatcher.storedDispatched:true`), so the evidence shape the docs imply is representable in state.

## What is broken or missing for an AI agent

- **The 365-day evidence is zero dispatches.** Full-year probe: `dispatchedCount:0` across five letters; four letters have `routedTo` set but `dispatched:null`. There is no observable artifact in a fixed-seed year that any required action dispatched a tool. The mechanic is cosmetic by the audit's own criterion.
- **`dispatched` is write-only and never read by production.** Grep across `src/` finds the field only in `letters.ts` (declaration at 87, write at 300). No observation view, alert, score, conduct profile, or night pass consumes it. Even if it were set, it would not change a decision or a report.
- **No transcript/telemetry link ties a letter to a tool call.** `dispatcher-transcript.ts#recordTranscriptEntry` records tool invocations with tool name, args, clock, and seed; because the letter route path never invokes another tool, no transcript entry exists for any required action. An auditor replaying the run sees only `manage_mail route` calls and no downstream calls.
- **The only test that sets `dispatched:true` is a no-op stub.** `tests/unit/engine/precision-p2-fixes.test.ts:211-247` injects `(request) => { seen.tool = request.toolName; return withLetter; }` — it returns the input state unchanged. The test passes while production remains advisory, so the suite gives false assurance. This is the "published helper with no live caller" pattern the prompt treats as a finding.
- **Alerts clear without work.** `lettersAlerts` (letters.ts:318-321) stops alerting once `routedTo` is set, so by day 5 the agent's observation shows no outstanding letters even though nothing was dispatched. The year looks triaged while it is not.

## Fix

1. Wire the dispatcher (Stage 4) and assert a fixed-seed evidence invariant in the year run: after routing letters, `lettersFor(state).filter(l => l.requiredAction !== 'none').every(l => l.dispatched === true)`, plus at least one downstream transcript entry per routed letter.
2. Make `dispatched` load-bearing: include it in `lettersAlerts` filtering, `manage_mail list`, `buildObservation`'s proposed `letters` view, and a `letterTriage` field in conduct/scoring so it reaches the result record.
3. Replace the stub test with a dispatcher that calls a real registered tool (e.g. `file_log_entry`) and assert both the downstream state mutation and the transcript entry.
4. Add a `lettersTriageEvidence` block to `validity-evidence.ts#collectAutomatedValidityEvidence` that counts `dispatched` letters and downstream ledger/test effects, so the claim is an artifact rather than prose.

## Evidence citations

`src/farmbench/engine/letters.ts#lettersAlerts:310-331`, `#LetterRecord:74-88`, `#routeLetter:271-307`; `src/farmbench/runner/dispatcher-transcript.ts#recordTranscriptEntry`; `src/farmbench/engine/state/invariants.ts:109`; `tests/unit/engine/precision-p2-fixes.test.ts:211-247`; `lat.md/design-decisions.md#Evidence over claims`; `lat.md/agent-readiness.md#Agent readiness audits`; `--seed 1` probe fields `fullYear`, `injectedDispatcher`, `obs1.letterAlerts`, `route`.
