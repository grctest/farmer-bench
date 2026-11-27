# Stage 3 — Weather survival

Verdict: **Partially functional** (weather factor is live but does not reach stand population or quality).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | n/a | Engine settlement, not a tool |
| Reachable | Pass | `useTransplantBatch` calls `transplantWeatherFactor(seed, clock.day)` (source-verified) |
| Executed | Pass | Factor multiplies `establishmentBonusPct` before bounding to `[0,0.05]` (source-verified) |
| Effective | Fail | `transplantWeatherFactor` returns only `0.9`/`0.95`/`1` from `tMinC`; the largest crop bonus is 2.5%, so a frost-killed plug still receives ~2.25% bonus and a full-value established crop. No batch health field, no stand population or quality effect (source-verified) |
| Observable/recoverable | Pass | Weather is observable through `get_climate`, but no transplant-specific survival warning is published (source-verified) |
| Settled/durable | Pass | Bonus is spent once at planting settlement (`crop-completion.ts:1110`) (source-verified) |
| Repeatable/economical | Not verifiable | No fixed-seed run; a weather-killed plug becoming full-value is source-derivable |

## Trace

`transplantWeatherFactor` (`engine/transplants.ts:182`) reads `dailyWeather(seed, day)` and returns `0.9` when `tMinC <= 0`, `0.95` when `tMinC <= 5`, else `1`. `useTransplantBatch` (`:219`) writes `transplantBonusPct = max(existing, round(profile.establishmentBonusPct * 100 * weatherFactor)/100)`. `establishmentBonusPct` (`engine/yield.ts:484`) consumes `priorBonusPct` at `crop-completion.ts:913`, and `crop-completion.ts:1110` removes `transplantBonusPct` after settlement. There is no health or survival state on `TransplantBatchState` (`transplants.ts:44-53`), and `planterPopulationFactor`/`yieldPopulationFactor` at `crop-completion.ts:920-926` do not read the transplant weather factor. Finding **F102-01 (High)** is recorded in [findings-and-fixes.md](findings-and-fixes.md). No runtime probe was run.
