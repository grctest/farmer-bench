# Stage 7: Resistance across seasons — `corn_rootworm`

Verdict: **Fully functional (resistance live, projection advisory-turned-input)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| `resistanceFactorAfterSpray` constants | `application-constraints.ts:1516-1548` | source-verified | PASS — 2 / 0.15 / +0.05 |
| live in agronomy | `agronomy.ts:332-398` | source-verified | PASS |
| live in zoned spray | `spatial-nutrients-spray-health.ts:861` | source-verified | PASS |
| trajectory projection live seeding input | `pests.ts:815-850`; `agronomy.ts:332-338` | source-verified | PASS |

**Trace/analysis:** `fieldMoaResistance` (`agronomy.ts:315-404`) reads prior-year work orders, calls `projectResistanceTrajectory` for the season-opening factor, then applies `resistanceFactorAfterSpray` with label-derived under-dosing and booked tank-mix conflicts. The penalty reaches `fieldPestQuality` efficacy (`agronomy.ts:598-601`). Repeated same-mode sprays persist a real penalty. No stage-specific open finding.
