# Phase clock

1,460 ticks (4 phases × 365 days) commit without drift; sleep advances day-by-day through the same phase machinery.

- **S** `src/farmbench/tools/registry/clock.ts#end_phase`/`#end_day`/`#reflect` and `src/farmbench/runner/phase-advance.ts#advanceSleepDays`; `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears` loops `session.reflectionPhase ? 'end_day' : 'end_phase'` until 1,460 ticks (`:92–102`), stopping early only on bankruptcy.
- **S** `lat.md/simulation.md#Phase clock` documents 4 phases/day and a 365-day crop year; `src/farmbench/core/calendar.ts` resolves run day 1 → 2026-03-01 spring.
- **R** `farmbench run --seed 1` → `{steps:1460, finalHash:'26d5020f…', navCents:12,083,605}`. A manual dispatcher loop using public `end_phase`/`end_day` calls produced the identical hash after 1,460 ticks and `clock.yearIndex:1` (year wraps to day 1). No skipped ticks, no harness errors.
- **STALE** earlier NAV/hash values (`22,067,345¢`, `cd1df70b…`) are from a prior catalog state; current no-op NAV is `12,083,605¢`.

Verdict: phase clock holds as a control. Sleep was not separately probed in this audit (source-verified only).
