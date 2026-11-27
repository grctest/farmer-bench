# Stage 11 — Profit, invariants and repeatability

**Verdict: Partial — state durability source-verified; economics not probed.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Registration/inspection/repair costs | `infrastructure.ts:124-165` (100,000¢ registration, 15% repair), `infrastructure-assets.ts:523-542` (repairs/cash), `crop-operations.ts:1211-1219` (construct work order) | Balanced postings; no double charge via construct idempotency | S |
| Benefit prevented | `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay:178-196` (45% derate for failed ditch), `scheduler/index.ts` field block, `farm-security.ts#theftExposureFactor` (fence/gate only) | Real drainage/field-access consequence on tiled fields; no ditch-specific theft/power benefit | S |
| Second year persists | `registeredYearIndex`/`lastInspectedYearIndex`, `infrastructure-service.ts#infrastructureOverdueDays:89-101` | Condition, due day and failure stamps persist and overdue accrues across year boundary | S |
| Invariants | `assertStateInvariants:175` → `assertInfrastructureState:1293-1352` | Bounded, unique, dated assets on every validated tick | S |
| Profitability | none computed for one ditch | No fixed-seed season; economic viability not claimed | S |

## Complete trace

- **Public tool → handler → engine**: stages 01–10.
- **Scheduler / Night caller**: `automation.ts:383`, `events.ts:611-644`, `crop-operations.ts:1213`.
- **Persistence / scoring**: `scoring.ts#computeDetailedNav:557-565`, `scoreFarmRun`.
- **Technical support verdict**: **Partially functional** (INF-01…05).
- **Economic viability verdict**: **Not verifiable (source-only)**.
- **Evidence class**: S; R none.
