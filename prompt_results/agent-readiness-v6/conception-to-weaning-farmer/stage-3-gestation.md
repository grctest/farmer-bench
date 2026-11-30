# Stage 3: gestation (conception-to-weaning, v6 re-run)

**Verdict:** Partially functional. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Symbol | Current source | Clock authority | Evidence |
|---|---|---|---|---|
| Effective | `BREEDING_WINDOWS` | `engine/livestock-breeding.ts` | species gestation authority | source-verified |
| Executed | `advanceHerdGestation`, `advanceGestation` | `livestock-breeding.ts:233`, called by `livestock-tick.ts:706` | Night livestock tick advances `daysBred` | source-verified |
| Observable | due-date readout | `engine/observe-views.ts:1872-1873`, `tools/registry/foundation.ts:571-572` | publishes `forecastOnly` with `dueDay` | source-verified |
| Gap | timed-AI parturition item | `engine/advanced-reproduction.ts:415` writes `forecastOnly: true` | not the birth trigger | source-verified |

## Trace

The live birth clock is `daysBred` advanced by `advanceHerdGestation` in the Night livestock tick, using `BREEDING_WINDOWS` as authority; loss risks and rebreeding state are part of that pass. `scheduleSyncProtocol` also writes a `parturition` schedule item flagged `forecastOnly: true` (`advanced-reproduction.ts:415`), which the readout now explicitly publishes (`observe-views.ts:1872`, `foundation.ts:571`). An agent treating that item as the birth trigger will mis-time observation and rebreeding — C-02 (Medium, partially closed by the `forecastOnly` label). Natural service in the interim prevents the timed AI from overwriting `bred`.

Finding link: [C-02](../findings-and-fixes.md#c-02--timed-ai-parturition-rows-are-forecast-only-the-real-birth-clock-is-daysbred-partially-closed).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) C-02 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`.
Changed files: `src/farmbench/engine/livestock-breeding.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/observe-views.ts`. Historical stage analysis above is retained; no runtime probe was run.
