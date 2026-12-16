# Stage 7 - Repeatable and economical

**Gate:** second cycle works, guards fail safely, fixed-seed 365-day run reaches terminal state.

| Check | Evidence | Class |
|---|---|---|
| Guards fail safely | sub-skill/exhausted/over-cap refusals return unchanged state | source-verified |
| Durable across seasons | worker and soil-test state persist in `FarmState` | source-verified |
| 365-day run | not executed | not verified |
| Economics | field band 1500-2600¢/h, ramp hours 1.25x/1.5x priced in hours, not cash | source-verified for prices only |

Trace: full season · `runTick` · `assertStateInvariants` · `scoreFarmRun` · not verified at runtime.

Assessment: Not verifiable source-only. Probe: fixed seed, one field worker, 30 soil tests over 365 days with ramp completion.
