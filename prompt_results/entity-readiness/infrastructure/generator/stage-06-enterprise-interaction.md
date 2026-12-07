# Stage 6 — Interaction with the enterprise it serves

A generator's condition must change the powered systems it serves, not just publish a notice.

## Verdict

**Fully functional for the primary interaction.** `generatorInfrastructureFactor` is read by `generatorUsable`, which feeds `powerAvailable`, which governs automation execution and the power continuity bucket. This is the bridge the prompt requires, and it exists in current source.

## Evidence matrix

| Claim | Location | Class |
|---|---|---|
| `generatorInfrastructureFactor` returns 0 if any generator is failed or condition ≤20 | `src/farmbench/engine/power-system.ts:120-131` | source-verified |
| `generatorUsable` consumes it | `src/farmbench/engine/power-system.ts:132-152` | source-verified |
| `powerAvailable` consumes `generatorUsable` and effective capacity | `src/farmbench/engine/power-system.ts:215-224` | source-verified |
| Automation rules gate on `powerAvailable` | `src/farmbench/engine/automation.ts:519` | source-verified |
| `derivePowerAvailabilityFactor` consumes the same factor | `src/farmbench/engine/power-system.ts:175-195` | source-verified |
| `structureProvidesService` is barn/shed only; `failedStorageSpoilageFactor` is bin/silo/flower-cooler only | `src/farmbench/engine/infrastructure-assets.ts:1150-1200`; `housing.ts:386`; `storage.ts:1894`; `market-system.ts:527` | source-verified |
| With multiple generators, **any** failed generator zeroes the factor for all | `src/farmbench/engine/power-system.ts:125-130` | source-verified |

## Trace

- **Public tool/action:** automation execution; `get_power_status`.
- **Registration/availability predicate:** power seam exists.
- **Handler:** `generatorUsable`, `powerAvailable`.
- **Engine mutation:** unpowered rules are skipped.
- **Scheduler/Night caller:** `runNightAutomations`.
- **Persisted state/invariants:** `PowerState` + asset condition.
- **Observation/alert:** power status and reserve alert.
- **Ledger/NAV settlement:** fuel expense; optional power continuity bucket.
- **Exact symbols:** `generatorInfrastructureFactor`, `generatorUsable`, `powerAvailable`.
- **Evidence class:** source-verified.

## Notes

`generatorInfrastructureFactor` uses "any failed → 0" rather than summing healthy capacity. On a farm with two generators, one failure removes all backup capacity even though a healthy unit remains (finding G-03).
