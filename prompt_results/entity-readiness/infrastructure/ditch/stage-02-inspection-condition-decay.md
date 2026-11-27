# Stage 02 — Inspection and condition decay

**Verdict: Functional.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `inspectInfrastructureAsset` uses `min(0.95, ((100−condition)/100)×0.3 + overdue×0.002)` | `engine/infrastructure-assets.ts#inspectInfrastructureAsset:410-461`, risk at `424-427` | Exact formula | S |
| Seeded `machinery` stream `infrastructure:<id>` | `infrastructure-assets.ts:428-434` | `uniform(seed,'machinery',state.clock.day,\`infrastructure:${assetId}\`,0)` | S |
| Failed draw sets `failed`/`failedYearIndex`/`failedDay`, not the condition penalty | `infrastructure-assets.ts:440-446` | Only failure stamps; condition unchanged at inspection | S |
| `max(0, conditionPct − 15)` at Night | `advanceInfrastructureNight:1420-1427` | Applied by Night, not inspection | S |
| Passed inspection updates date stamps | `infrastructure-assets.ts:437-439` | `lastInspectedYearIndex`/`lastInspectedDay` written on every inspection | S |
| Due-day clock advances across year boundary | `infrastructure-service.ts#infrastructureOverdueDays:89-101` | Origin from persisted `lastInspectedYearIndex ?? registeredYearIndex ?? yearIndex-1`; absolute `(yearIndex-origin)*365 + day - dueDay` | S |

## Complete trace

- **Tool / action**: `inspect_infrastructure_asset` (`infrastructure.ts:187-226`), requires `context.seed` else `VALIDATION_ERROR` (`199-205`).
- **Handler**: `infrastructure.ts:196-216` → `inspectInfrastructureAsset` → result code `INSPECTION_DEFECT` on failed draw.
- **Engine mutation**: asset stamps + `applyInfrastructureServiceDerates`; no cash posted.
- **Scheduler / Night caller**: separate Night failure path (`advanceInfrastructureNight`, stage 03).
- **Persisted state / invariants**: failure stamps validated by `assertInfrastructureState:1344-1351`.
- **Observation / alert**: status tool `enablingTool:'inspect_infrastructure_asset'` when overdue.
- **Ledger / NAV**: no direct ledger; NAV write-down occurs at Night failure and scoring (stage 09).
- **Evidence class**: S; no runtime probe.
