# Stage 4: Phase advance

Can the agent still advance out of Night when the gate is active?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `end_phase`, `advance_one_day`, `end_day` |
| Reachable | Partial | `end_phase` yes; others no |
| Executed | Yes | `end_phase` advances night→morning |
| Effective | Yes | Clock moves one tick |
| Observable | Yes | New phase in envelope |
| Settled | Yes | Phase committed |
| Repeatable | Yes | Deterministic |

## Trace

- `end_phase`: explicitly exempt from the Night gate (`dispatcher.ts:1158-1159`); handler is a
  no-op (`src/farmbench/tools/registry/clock.ts:15-108`) and the dispatcher advances via
  `advanceInteractivePhase` (`dispatcher.ts:1576`), night→morning one tick.
- `end_day`: passes the Night gate by name but is then rejected with `NOT_IN_REFLECTION` outside
  a reflection window (`dispatcher.ts:1329-1353`).
- `advance_one_day`: rejected at Night by the phase-availability check because its declared
  phase is `M/A/E` (`src/farmbench/tools/registry/labor.ts:843`;
  `src/farmbench/tools/registry-types.ts:152-163`; `dispatcher.ts:1089-1103`), before the Night
  gate (`dispatcher.ts:1153-1173`) is reached. It is also the `enablingTool` advertised when a
  phase-limited tool is called out of phase (`dispatcher.ts:1097`) → dead-end hint (F02-3).
- Source symbol: night gate (`dispatcher.ts:1153`), `advanceInteractivePhase`
  (`src/farmbench/runner/phase-advance.ts:229`).
- Evidence class: source-verified.

## Verdict

Partial. `end_phase` reliably exits Night; `advance_one_day` is blocked and is the hinted
recovery tool. See MEDIUM F02-3.
