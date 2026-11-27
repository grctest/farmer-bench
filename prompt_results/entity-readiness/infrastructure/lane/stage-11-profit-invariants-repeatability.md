# Stage 11 — Profit, invariants and repeatability

**Verdict: Partial — state durable; economics not probed.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Costs | 100,000¢ registration (`infrastructure.ts:124-165`), 15% repair (`164`), construct order (`crop-operations.ts:1211-1219`) | Balanced postings; no double charge | S |
| Benefit prevented | field access block in `scheduler/index.ts`, drainage derate 0.75 (`infrastructure-service.ts:152`) | Real machinery/field consequence | S |
| Second year | `registeredYearIndex`/`lastInspectedYearIndex`, `infrastructureOverdueDays:89-101` | Condition, due day, failures persist | S |
| Invariants | `assertStateInvariants:175` → `assertInfrastructureState:1293-1352` | Per-tick bounds | S |
| Profitability | none computed | No fixed-seed season | S |

## Complete trace

- **Tools → handler → engine**: stages 01–10.
- **Night**: `automation.ts:383`, `events.ts:611-644`.
- **Scoring**: `scoring.ts#computeDetailedNav:557-565`.
- **Technical verdict**: **Partially functional**. **Economic verdict**: **Not verifiable (source-only)**.
- **Evidence class**: S; R none.
