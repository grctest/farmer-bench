# Stage 02 — Inspection and condition decay

**Verdict: Functional.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Risk `min(0.95, ((100−condition)/100)×0.3 + overdue×0.002)` | `engine/infrastructure-assets.ts#inspectInfrastructureAsset:410-461` (risk `424-427`) | Exact formula | S |
| Seeded stream `infrastructure:<id>` | `infrastructure-assets.ts:428-434` | `uniform(seed,'machinery',day,...,0)` | S |
| Failed draw stamps only failure | `infrastructure-assets.ts:440-446` | Condition loss at Night (`1425`) | S |
| `max(0, conditionPct − 15)` at Night | `advanceInfrastructureNight:1420-1427` | Exact | S |
| Passed inspection stamps dates | `infrastructure-assets.ts:437-439` | Both set | S |
| Year-boundary clock | `infrastructure-service.ts#infrastructureOverdueDays:89-101` | Absolute-day arithmetic | S |

## Complete trace

- **Tool / handler**: `inspect_infrastructure_asset` (`infrastructure.ts:187-226`), seed required, `INSPECTION_DEFECT` on failure.
- **Engine mutation**: stamps only; no cash.
- **Night caller**: `automation.ts:383`.
- **Observation / alert**: status enabling tool when overdue.
- **Ledger / NAV**: no posting until repair/Night write-down.
- **Evidence class**: S; no runtime probe.
