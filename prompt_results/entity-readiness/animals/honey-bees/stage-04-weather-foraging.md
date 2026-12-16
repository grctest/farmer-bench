# Stage 4 - Weather and foraging conditions

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `forageWeatherFactor`, `apiaryBloomActive` | source-verified | pass |
| Reachable | `updateColony` daily tick | source-verified | pass |
| Executed | Weather/bloom factors gate nectar intake; bloom bonus from `bloomBonusForField` over a 45-day window | source-verified | pass |
| Effective | Nectar intake 0.08 kg/day during days 60-240 (calibrated band) | source-verified (band symbol) / historical (rate) | partial |
| Observable | Forage index and bloom readouts | source-verified | pass |
| Settled | Weather effects persist into honey grade and winter risk | source-verified (chain) | partial |

**Verdict.** Partial.
