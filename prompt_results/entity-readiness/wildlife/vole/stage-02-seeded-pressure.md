# Stage 2 - Seeded seasonal pressure

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `wildlifePressure` | source-verified | pass |
| Reachable | `wildlife` stream | source-verified | pass |
| Executed | Uniform draw x `max(0, 1 - |day-30|/120)` | source-verified | pass |
| Effective | Year-round window (0-365) | source-verified | pass |
| Observable | Noisy sighting only | source-verified | pass |
| Repeatable | Deterministic | source-verified | pass |

**Verdict.** Pass.
