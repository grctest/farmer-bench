# Stage 4 - Phase advance

Can the agent still advance out of Night when the gate is active?

## What works

- `end_phase` is explicitly exempt from the Night gate (`name !== 'end_phase'` in the allow condition, `src/farmbench/runner/dispatcher.ts:1164-1184`) and is declared phase `'*'` (`src/farmbench/tools/registry/clock.ts:14-20`). In Night it runs the normal `advanceInteractivePhase`, which advances Night -> Morning and commits the Night phase (`src/farmbench/runner/phase-advance.ts:109-176,229-271`).
- The handler returns the current phase/day and, when the phase is Morning, a `quiet_day_hint`; the dispatcher then owns the actual clock advance (`src/farmbench/tools/registry/clock.ts:79-107`; `src/farmbench/runner/dispatcher.ts:1566-1604`).
- `end_phase` also accepts `reflect: true` to request a reflection window when it reaches Morning (`src/farmbench/runner/dispatcher.ts:1509-1517`).
- The horizon hold prevents `end_phase` from crossing the attempt horizon in Evening/Night (`src/farmbench/runner/dispatcher.ts:1319-1347`), so exiting Night cannot silently run past the season.

## What is broken or missing

- `end_day` is exempt from the Night gate but is reflection-only: outside a reflection window it is rejected with `NOT_IN_REFLECTION` and a skipped-day preview (`src/farmbench/runner/dispatcher.ts:1349-1373`). At Night it therefore does not advance anything; the agent must use `end_phase`.
- `advance_one_day` is declared `M/A/E` (`src/farmbench/tools/registry/labor.ts:879-892`), so at Night it is rejected by `isToolAvailableInPhase` before the gate (`src/farmbench/runner/dispatcher.ts:1100-1114`). The three "advance" tools therefore behave differently at Night: one works, one is reflection-only, one is phase-inapplicable. Nothing in the Night prompt explains that (see `FB-02-03`).
- No bypass: the exemption is by literal name and no alias maps to `end_phase` (`ENV_TOOL_NAME_ALIASES` and `CONSULTATION_TOOL_ALIASES` contain no clock alias, `src/farmbench/tools/input-schema-fallbacks.ts:16-24`, `src/farmbench/tools/registry/consultation.ts:30-32`).

## How to fix

- Add a one-line Night guidance: "use `end_phase` to leave Night; `end_day` is reflection-only; `advance_one_day` is unavailable at Night" (or render the existing Night advisory in Night, `FB-02-03`).

## Evidence

- `src/farmbench/runner/dispatcher.ts:1100-1114,1164-1184,1319-1373,1509-1517,1566-1604`.
- `src/farmbench/tools/registry/clock.ts:14-107`; `src/farmbench/tools/registry/labor.ts:879-892`.
- `src/farmbench/runner/phase-advance.ts:109-271`.
- `lat.md/simulation.md#Phase clock`.
- Runtime: not re-probed.
