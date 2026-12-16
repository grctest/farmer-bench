# Stage 7 - Repeatable and economical

**Gate:** second cycle, safe guards, fixed-seed 365-day terminal state.

| Check | Evidence | Class |
|---|---|---|
| Guards fail safely | late/no-show/exhaustion paths are bounded and non-destructive | source-verified |
| Durability | duties and specialties persist across seasons in `FarmState` | source-verified |
| 365-day run | not executed | not verified |
| Economics | livestock band 1600-2800¢/h; night exposure is fatigue, not a cash premium found in source | source-verified for prices only |

Trace: full season · `runTick` · `assertStateInvariants` · `scoreFarmRun` · not verified at runtime.

Assessment: Not verifiable source-only. Probe: fixed seed, one livestock hand, daily feed/water/bedding duties plus one lambing_watch night for 365 days.
