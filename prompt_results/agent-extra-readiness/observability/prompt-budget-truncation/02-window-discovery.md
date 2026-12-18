# Stage 2 - Window discovery

## What this stage must prove

The observation budget the day is assembled against is explicit, model-derived, or a
disclosed fallback, and a degraded discovery cannot masquerade as a discovered budget. The
contract is `lat.md/providers.md#Session loop` and
`src/farmbench/providers/session.ts#discoverObservationChars`.

## What works

`#discoverObservationChars` (session.ts:336-411) implements the documented order:

1. an explicit `maxObservationChars` (or `modelContextTokens * 4`) wins, source `explicit`;
2. otherwise `adapter.listModels()` is consulted and the matching model's
   `contextTokens * CHARS_PER_TOKEN` is used, source `model-context:<n>`;
3. otherwise 12,000 characters, with a distinct source for every failure:
   `fallback:empty-list`, `fallback:model-not-found`, `fallback:invalid-context`,
   `fallback:list-error` and plain `default`.

The degraded cases set `degraded: true` and carry an `error` string (session.ts:359-404), and
`runProviderDay` records `contextDegraded` and `contextError` on the transcript and the day
result (session.ts:704-707, 818). `src/farmbench/season/attempt.ts#executeAttempt` discovers
once (attempt.ts:525-532) and passes a `contextWindow` into every `runProviderDay`
(attempt.ts:533-540; session.ts:598-607), so one attempt cannot silently discover two
different windows. The usable window is floored at
`src/farmbench/providers/session.ts#MIN_USABLE_PROMPT_CHARS` = 4,000 (session.ts:319,
608-612).

## What is broken or missing for an AI agent

1. **Schema characters are not part of the discovered budget on the default path**
   (`PBT-10`). `includeToolSchemaChars` is false for `default` and every `fallback:` source
   (session.ts:764-769), while `providerToolsForSession` is still called and the schemas
   are still sent (session.ts:761-763, 944-960). The approximation from the committed
   manifest is about 1,556,000 characters for 517 tools. On a 12,000-character default
   window, `maxPromptChars` is computed as if the schema payload were zero, so the window
   can report "fits" for a request that cannot fit.
2. **No preflight adequacy check.** `src/farmbench/season/orchestration.ts` calls
   `preflightProvider(adapter, modelKey, undefined, { probe: false, ... })`
   (orchestration.ts:608-613) without `expectedContextTokens`, and
   `src/farmbench/providers/preflight.ts#preflightProvider` only compares a context when
   that option is supplied (preflight.ts:140-148). Nothing checks schemas plus the 4,000
   floor against the advertised window.
3. **Deterministic adapters advertise `contextTokens: 0`** (`PBT-11`), so the in-repo
   scripted and mock seasons always take `fallback:invalid-context` (season/cli.ts:647-655;
   session.ts:377-385) even though nothing failed.
4. **The floor that was applied is not durable** (`PBT-15`).
   `ProviderDayResult.contextFloorChars` is produced only when `floorChars > discovered.maxChars`
   (session.ts:169, 708-710) but is not carried into the attempt manifest:
   `src/farmbench/season/attempt.ts#executeAttempt` copies `contextSource`,
   `contextTokens`, `contextDegraded` and `contextError` (attempt.ts:612-616) but drops
   `contextFloorChars`. No reader anywhere references it.
5. **Operators have no CLI knob for the window.** `maxObservationChars` and
   `modelContextTokens` exist only on `ProviderDayOptions`/attempt options
   (session.ts:227, 228; attempt.ts:528-531); the season CLI exposes observability,
   perturbation, difficulty and span but not the prompt budget (season/cli.ts:114).

## How to fix

- Count the native schema payload on every path (cache it per phase), clamp it against
  `maxChars` before the floor, and surface `toolSchemaChars` in the window record even
  when the source is the default (`PBT-10`).
- In the season preflight, pass `expectedContextTokens` derived from the floor plus a
  measured schema allowance, and fail before the matrix starts rather than as an
  agent-attributed `CONTEXT_OVERFLOW` (`PBT-10`).
- Give `MockProvider`/`ScriptedProvider` a real context number in the season CLI
  (`PBT-11`).
- Add `contextFloorChars` to the attempt manifest or warnings (`PBT-15`).
- Optionally expose `--max-observation-chars`/`--model-context-tokens` on `farmbench season`
  and the dashboard job request so the budget is an explicit operator decision.

## Evidence

Source-verified: session.ts:319, 336-411, 598-612, 704-707, 764-769, 944-960;
attempt.ts:525-540, 612-616; orchestration.ts:608-613; preflight.ts:140-148;
season/cli.ts:114, 647-655. Committed-artifact measurement: schema size approximated from
`docs/reference/tools/*.json`. No runtime probe was run.
