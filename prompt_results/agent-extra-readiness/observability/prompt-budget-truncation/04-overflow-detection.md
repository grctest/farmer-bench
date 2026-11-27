# Stage 4 — Overflow detection

## Question

Is there a busy day where `estimatedChars` exceeds `maxPromptChars`, and what does the session do with it?

## Intended contract (docs)

`lat.md/providers.md#Session loop` (19–23) expects bounded retries and explicit failure outcomes; `lat.md/providers.md#Retries, telemetry, and evidence` (31–35) expects every attempt to leave transcript evidence. `lat.md/scoring.md#Failure attribution` (25–28) says `context_overflow` is a distinct terminal failure class preserved for diagnosis. `lat.md/providers.md#Prompt module` (37–41) frames the 12k window as keeping the richer observation inside the default budget.

## What works

- Overflow is explicit, not silent: `PromptWindow.overflow = estimatedChars > maxPromptChars` (`prompt.ts:399`) and there is no always-false `truncated` flag (covered by `tests/unit/providers/protocol-fidelity.test.ts:242-265`).
- On overflow, `runProviderDay` (`session.ts#runProviderDay:520-566`) records one transcript entry with `errorCode:'CONTEXT_OVERFLOW'`, `channel:'none'`, zero tool calls and zero usage, emits `started`/`failed` observer events with `failureClass:'context_overflow'`, and returns `result('context_overflow','context_overflow')` **before** `adapter.invoke` (line 632). Fixed-seed probe with `maxObservationChars:10`: `outcome:"context_overflow"`, `failureClass:"context_overflow"`, `requestCount:0`, adapter `invocations:0`, 1 transcript entry `CONTEXT_OVERFLOW`.
- The per-run artifact was captured: `/tmp/opencode/probe-observability-12/transcript.json` holds the overflow entry (`day`, `phase`, `errorCode:"CONTEXT_OVERFLOW"`, `channel:"none"`, `promptChars:10400`, `contextSource:"explicit"`).

## What is broken or missing for an AI agent

- **Trimming cannot prevent overflow on a genuinely busy day.** On a seed-1 day-340 state with 60 long notices and 40 alerts, `buildDayPrompt` applied every available trim (`trimmedSections:[notices,alerts,events,yesterday]`) yet `estimatedChars` stayed 25,346 — above the default 12,000 `maxPromptChars` and above every tested budget down to 3,000. All five budgets reported `overflow:true`. The observation's untrimmable fields (`fields`, `herds`, `workOrders`, `readiness`, `deadlines`) plus the fixed scaffold/200-name tool line dominate.
- When overflow occurs the agent receives **nothing** for that day: no prompt, no deadline, no enabling tool, no chance to act — the whole day is a `context_overflow` failure. A realistic no-op seed-1 day-340 prompt is only 9,176 chars and does not overflow, so the failure appears only when a season actually gets busy (the case the lens cares about).
- The overflow transcript entry records `promptChars:10400` even though the window was 10 chars — the prompt is fully assembled and discarded, so the diagnostic does not show what content would have been cut to fit.

## Fix

1. Add decision-critical protection before declaring overflow: never trim `deadlines`, high-severity alerts, or the `Available tools:` tokens; if the protected slice alone exceeds the budget, return an explicit `CONTEXT_OVERFLOW_DIAGNOSTIC` result carrying that slice instead of a blank overflow entry.
2. Make trim steps adaptive — after the fixed 25/5/25/25 caps, escalate to dropping whole low-value sections (e.g. `activity`, `fields`) before giving up; record the escalation in `window.trimmedSections`.
3. Log the assembled-but-rejected prompt length and the size of each observation field in the overflow entry so reports can identify which field drove the overflow.

## Evidence citations

`src/farmbench/providers/prompt.ts#buildDayPrompt:302-305`, `:312-379`, `:399`; `src/farmbench/providers/session.ts#runProviderDay:520-566`, `#result:441-470`; `src/farmbench/cli/commands/report.ts:25`, `src/farmbench/cli/commands/timeline.ts:38-53`; seed-1 probe fields `busyWindows[3000..12000].overflow:true`, `estimatedChars:25346`, `overflow.outcome:"context_overflow"`, `overflow.requestCount:0`, `overflow.providerInvocations:0`, `overflow.firstEntry.errorCode:"CONTEXT_OVERFLOW"`; artifact `transcript.json`.
