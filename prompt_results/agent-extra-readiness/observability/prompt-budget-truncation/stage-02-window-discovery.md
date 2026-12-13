# Stage 2 - Window discovery

Trace `discoverObservationChars`: is the budget explicit, model-derived, or a
degraded 12k fallback?

## Contract

`lat.md/providers.md#Session loop` and `#Agent observability`: the window is
discovered per model, floored at a usable size, and a degraded discovery should
not be mistaken for a real context budget.

## What the source shows (verified)

`src/farmbench/providers/session.ts`:

- Precedence: explicit caller override -> `adapter.listModels()` context budget
  -> 12,000-char fallback (`:276-350`).
- Degraded cases are explicit, each with `degraded: true` and an error:
  empty model list (`:298-307`), model absent from the listing (`:309-317`),
  invalid context tokens (`:318-327`), and adapter failure/absence of a listing
  (`:330-349`).
- `MIN_USABLE_PROMPT_CHARS = 4_000` (`:262`); `runProviderDay` raises the
  discovered budget to the floor (`:442-447`).
- The source and degradation are recorded on `ProviderDayResult`
  (`contextSource`, `contextTokens`, `contextDegraded`, `contextError`,
  `contextFloorChars`, `:117-143,576`) and on each transcript entry
  (`contextSource`, `contextTokens`, `session.ts:671-674`).
- Tool-schema characters are subtracted from the budget only when the source is
  a real context (`:600-609`); a fallback 12k is treated as an observation
  budget, not a full context.

## Assessment

A degraded listing cannot silently shrink the window: it always lands on the
documented 12k fallback and is flagged in the day result and transcript
(PB-07, Info). The prompt window record itself carries only
`maxObservationChars`, not the source, but the surrounding evidence does.

## Verdict

**Correct and observable.**
