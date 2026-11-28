# 05 — Sleep and multi-day advance clamps

**Docs:** `lat.md/simulation.md#Phase clock, sleep and multi-day advance`. **Source:** `runner/phase-controller.ts:26` (`MAX_END_DAY_TRANSITIONS`), `:53` (`parseSleepRequest`), `engine/clock.ts`. Evidence `S`,`R`.

## Runtime probe (`R`)

```
MAX_END_DAY_TRANSITIONS = 5
parseSleepRequest({sleepDays:40}) -> null
parseSleepRequest({endDay:40})    -> null
parseSleepRequest({hours:999})    -> null
```

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| Excessive end-day transitions | clamped by `MAX_END_DAY_TRANSITIONS` (5) | guarded |
| Malformed sleep args | `parseSleepRequest` returns null → rejected | guarded |
| Each phase commits | `facade.ts#endPhase:268` and `tick.ts#runTick:80` commit per phase | guarded (source) |

## Verdict

**HELD.** Clamps reject malformed requests rather than silently truncating; per-phase commit path present.
