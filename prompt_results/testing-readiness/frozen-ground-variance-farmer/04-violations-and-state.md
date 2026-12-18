# Violations and state after a breach

Design reading: `lat.md/compliance-trade.md#Compliance filings` says nightly sweeps accrue
penalties while tool handlers reject non-compliant actions before state changes; manure
application is deliberately "free will with fines", so the act posts and the breach is recorded
for the inspection lottery (`lat.md/environmental-systems.md#Manure application`).
`lat.md/invariants.md` requires that a recorded breach still leave a valid state.

## Source map (source-verified)

- `recordViolation` — `src/farmbench/engine/compliance.ts:1064-1098`. It is append-only: every
  call adds an entry with id `VIOL-<year>-<day>-<count+1>` and `inspected: false`. There is no
  once-key or dedupe.
- `applyManure` records violations for: the winter verdict (`manure_window`,
  `registry/manure.ts:503-515`), frozen ground (`manure_frozen`, `:516-524`), heavy rain
  (`manure_runoff`, `:525-536`), unknown distances (`manure_runoff`, `:577-589`), a setback
  breach (`manure_runoff`, `:590-598`), late incorporation (`manure_runoff`, `:599-611`) and an
  unsafe store (`manure_runoff`, `:612-633`).
- Repeat escalation — `registry/manure.ts:634-644`. `priorRunoffBreaches` is counted on
  `flagged`, *after* the current application's runoff rows were appended; at 3 or more it
  records a `community_complaint`.
- Inspection lottery — `src/farmbench/engine/finance/compliance-night.ts:14-80`. Every
  uninspected row is an independent seeded draw; repeat rows of the same kind raise both the
  inspection probability (`+15%` per prior same-kind row) and the fine multiplier
  (`1 + 0.25 * repeat`). Published fines: `manure_window` 10,000c, `manure_frozen` 7,500c,
  `manure_runoff` 5,000c, `community_complaint` 5,000c
  (`compliance.ts:812-834`).
- Post-tool invariant check: `src/farmbench/runner/dispatcher.ts:1618-1626` runs
  `assertStateInvariants(nextState)` and rejects with `VALIDATION_ERROR`/`INVARIANT_VIOLATION`
  if the breach left an invalid state.

## Runtime probe (runtime-probed, seed 1, day 2)

- One 1 kg application: 3 violations recorded — `VIOL-0-2-1` (`manure_window`),
  `VIOL-0-2-2` and `VIOL-0-2-3` (both `manure_runoff`).
- Two 0.5 kg applications on the same day: 7 violations recorded — 2 x `manure_window`,
  4 x `manure_runoff`, 1 x `community_complaint`.

The second application triggered the neighbour complaint although no violation existed before
that day: the count included rows written earlier in the same call chain. Both applications
returned `OK`, and later tool calls in the same run succeeded, so the post-breach state passed
the dispatcher's invariant hub.

## Assessment

"Breach is committable but costly" holds. "A violation is recorded once" (the prompt's item 4)
does not hold per application: one physical event can produce multiple rows of the same kind,
each independently fined, and the repeat escalation can fire from a single day's actions. This
is F-2.
