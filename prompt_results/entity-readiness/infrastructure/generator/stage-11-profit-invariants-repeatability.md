# Stage 11 — Profit, invariants and repeatability — generator

**Verdict: Not verifiable (source-only).**

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Registration/repair costs are published integers | source-verified | infrastructure-service.ts:72-80; infrastructure.ts:164 |
| State (condition, due, failure stamps) persists across ticks/year | source-verified | infrastructure-assets.ts:153-178; advanceInfrastructureNight :1394-1496 |
| Invariants checked every tick | source-verified | state/invariants.ts:175 via tick.ts:103 |
| 365-day profitability for this entity | not established | no runtime season executed |

## Trace

- Registration costs 100,000c (non-bin kinds) and repair costs `max(1, round(100000*0.15))` = 15,000c (infrastructure.ts:124,164). Inspection requires no cash; Night failure is seeded. The economic value is the avoided theft/field-block/service loss described in stage 06, but no fixed-seed run was executed to quantify it.
- Persistence: `registeredYearIndex`, `lastInspectedYearIndex/Day`, `failedYearIndex/Day` and `lastConstructWorkOrderId` are persisted fields; `infrastructureOverdueDays` carries them across the year boundary (infrastructure-service.ts:89-101). `assertStateInvariants` runs on every tick (tick.ts:103).
- **Technical support:** Partial — the mechanics are source-verified with the gaps in F-01..F-05. **Economic viability:** Not verifiable — neither generic reference profitability nor one seed (none run) establishes entity profitability, and the registration at condition 80 vs full basis creates an immediate NAV/cash asymmetry (F-07).

No runtime probe was performed; no claim of reaching terminal state is made.
