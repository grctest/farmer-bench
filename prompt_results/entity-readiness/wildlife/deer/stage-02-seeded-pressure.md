# Stage 2 - Seeded seasonal pressure

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `wildlifePressure` in `src/farmbench/engine/wildlife.ts` | source-verified | pass |
| Reachable | Dedicated `wildlife` RNG stream | source-verified | pass |
| Executed | uniform draw x triangular band `max(0, 1 - |day-peak|/spread)`, rounded 2 dp | source-verified | pass |
| Effective | No baseline term, zero for non-host crops | source-verified | pass |
| Observable | Hidden truth never published; observation adds bounded noise | source-verified | pass |
| Repeatable | Same seed/day/field -> same draw | source-verified | pass |

**Verdict.** Pass.
