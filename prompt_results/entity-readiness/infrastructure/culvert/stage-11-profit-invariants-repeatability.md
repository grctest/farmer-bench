# Stage 11 — Profit, invariants and repeatability

**Verdict: Partial — state durable; economics not probed.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Costs | registration 100,000¢ (`infrastructure.ts:124-165`), 15% repair (`164`), construct work order (`crop-operations.ts:1211-1219`) | Balanced postings, no double charge | S |
| Benefit prevented | drainage derate 0.55 (`infrastructure-service.ts:151`), field block in scheduler | Real consequence on tiled fields | S |
| Second year | `registeredYearIndex`/`lastInspectedYearIndex`, `infrastructureOverdueDays:89-101` | Condition, due day, failure history persist | S |
| Invariants | `assertStateInvariants:175` → `assertInfrastructureState:1293-1352` | Bounded/unique/dated assets per tick | S |
| Profitability | none computed | No fixed-seed season; no economic claim | S |

## Complete trace

- **Tools → handler → engine**: stages 01–10.
- **Night**: `automation.ts:383`, `events.ts:611-644`.
- **Scoring**: `scoring.ts#computeDetailedNav:557-565`.
- **Technical verdict**: **Partially functional**. **Economic verdict**: **Not verifiable (source-only)**.
- **Evidence class**: S; R none.
