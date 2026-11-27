# Stage 02 — Inspection and condition decay

**Verdict: Functional.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Risk `min(0.95, ((100−condition)/100)×0.3 + overdue×0.002)` | `engine/infrastructure-assets.ts#inspectInfrastructureAsset:410-461`, risk at `424-427` | Exact formula | S |
| Seeded `machinery` stream `infrastructure:<id>` | `infrastructure-assets.ts:428-434` | `uniform(seed,'machinery',day,\`infrastructure:${assetId}\`,0)` | S |
| Failed draw sets failure stamps only | `infrastructure-assets.ts:440-446` | Condition penalty applied at Night (`1425`), not inspection | S |
| `max(0, conditionPct − 15)` at Night | `advanceInfrastructureNight:1420-1427` | Exact loss | S |
| Passed inspection updates dates | `infrastructure-assets.ts:437-439` | Both stamps written | S |
| Due clock across year boundary | `infrastructure-service.ts#infrastructureOverdueDays:89-101` | Absolute-day arithmetic from persisted origin | S |

## Complete trace

- **Tool / handler**: `inspect_infrastructure_asset` (`infrastructure.ts:187-226`), seed required (`199-205`), returns `INSPECTION_DEFECT` on failed draw.
- **Engine mutation**: stamps + service derates; no cash.
- **Night caller**: separate failure path from `automation.ts:383`.
- **Persisted state / invariants**: failure dates validated at `infrastructure-assets.ts:1344-1351`.
- **Observation / alert**: status `enablingTool:'inspect_infrastructure_asset'` when overdue.
- **Ledger / NAV**: no posting until repair/Night write-down.
- **Evidence class**: S; no runtime probe.
