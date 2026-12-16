# Stage 2 - Seeded seasonal pressure

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `wildlifePressure` | source-verified | pass |
| Reachable | `wildlife` RNG stream | source-verified | pass |
| Executed | Uniform draw x `max(0, 1 - |day-120|/90)`, 2 dp | source-verified | pass |
| Effective | No baseline; zero outside the window | source-verified | pass |
| Observable | Bounded noisy sighting only | source-verified | pass |
| Repeatable | Deterministic per seed/day/field | source-verified | pass |

**Verdict.** Pass.
