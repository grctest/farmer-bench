# 02 — Window discovery

## Scope

Trace `discoverObservationChars`: is the chosen budget explicit,
model-derived, or a degraded 12k fallback? Does a failed listing silently
shrink the window? (`prompts/.../12-prompt-budget-truncation-farmer.md` §3.2;
`lat.md/providers.md#Session loop`).

## What the contract says

- "Context sizing prefers an explicit `maxObservationChars`, then the adapter's
  listed `contextTokens` times 4, then a 12,000-character default; a failed
  model listing falls back but is marked `contextDegraded`, so reports cannot
  mistake it for a discovered budget, and the usable window is floored at
  `MIN_USABLE_PROMPT_CHARS = 4,000` characters"
  (`lat.md/providers.md#Session loop`).
- `CHARS_PER_TOKEN = 4` (`providers/prompt.ts:144`).

## What works

`probe-02` exercises the full decision table:

| Case | `maxChars` | `source` | `contextTokens` | `degraded` |
|---|---|---|---|---|
| Scripted empty listing | 12,000 | `fallback:empty-list` | null | true |
| Scripted model with `contextTokens: 0` | 12,000 | `fallback:invalid-context` | null | true |
| Scripted model with `contextTokens: 32768` | 131,072 | `model-context:32768` | 32768 | false |
| Mock empty listing | 12,000 | `fallback:empty-list` | null | true |
| Mock model with `contextTokens: 8192` | 32,768 | `model-context:8192` | 8192 | false |
| Explicit 20,000 | 20,000 | `explicit` | 5000 | false |

A full `runProviderDay` with an empty-model `ScriptedProvider` records
`contextSource: "fallback:empty-list"`, `contextTokens: null`,
`contextDegraded: true` on the result and on the turn evidence. A degraded
listing does not silently masquerade as a discovered budget — it is labelled.
The 12k fallback and the 4,000-char floor come from
`session.ts:328` / `session.ts:345-419` and `session.ts:619-621`.

## What is broken or missing for an agent

- **A model-derived window is immediately destroyed by the tool-schema
  subtraction.** `probe-06` shows a scripted adapter reporting
  `contextTokens: 32768` gives `budgetChars = 131,072` but
  `toolSchemaChars = 1,816,083` → `maxPromptChars = 0` → the prompt is cut to
  `3,999` chars (`truncated: true`). The same arithmetic holds for 128k tokens
  (512,000 chars): 1,816,083 > 512,000. So "model-derived" and "degraded 12k"
  both collapse, and the discovered budget never reaches the agent.
- **The `PromptWindow` record carries no `contextSource`/`contextDegraded`.**
  Those fields are added by `promptWindowEvidence` only on the session
  transcript entry (`session.ts:533-566`), not on the window itself; a caller
  that builds a prompt directly (or reads only `window`) cannot tell a degraded
  fallback from a discovered budget.
- **The fallback is 12,000 chars while the seed-1 observation on day 1 is
  97,880 chars** (`probe-03`). Every fallback-window turn is therefore
  floor-truncated from day 1, so the "budget" is effectively a fold-down to the
  floor plus its critical payload.

## Evidence

- `source-verified`: `src/farmbench/providers/session.ts#discoverObservationChars`
  (line 345), `MIN_USABLE_PROMPT_CHARS` (line 328),
  `src/farmbench/providers/prompt.ts#CHARS_PER_TOKEN` (line 144).
- `runtime-probed-seed1`: `probes/probe-02-window-discovery.seed1.ts` /
  `.seed1.out`; `probes/probe-03-prompt-assembly.seed1.ts` / `.seed1.out`;
  `probes/probe-06-enabling-tool-survival.seed1.ts` / `.seed1.out`.
- Finding references: F1 (schema chars collapse), F8 (missing output reserve
  on the prompt budget).

