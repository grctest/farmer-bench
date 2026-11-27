# Entity readiness audit — wind turbine site (`wind-turbine`, energy)

## Overall verdict

**Partially functional.** Technical support: **Partially functional** (field conversion, annual wind-multiplier generation, once-per-year contract settlement, export and NAV are real paths; the same schema/outage/lien/observation defects apply). Economic viability: **Not profitable within one 365-day horizon** by source-derived arithmetic; no runtime season was probed.

## Persona and evidence basis

Adopted persona: one field-converted `wind` site, staged at 1 acre. Fixed seed: published run seed via `createRun`/`publishWeatherSeed`, fallback `energyWeatherSeedForState`; no dispatcher probe. Ruleset: `standard`. Opening scenario: canonical opening (10,000,000¢ cash, 40-acre F-001, 60-head layer herd). Horizon: 365 days / 4 phases. Claims are **source-verified**, **committed-artifact** (lat.md/README/CHANGELOG), **historical** (prior audits) or **runtime-probed** (none). No runtime success claimed.

## Stage index

1. [Stage 01 — Identity and economics](stage-01-identity-economics.md)
2. [Stage 02 — Field conversion and structure](stage-02-field-conversion-structure.md)
3. [Stage 03 — Generation physics](stage-03-generation-physics.md)
4. [Stage 04 — Weather dependence](stage-04-weather-dependence.md)
5. [Stage 05 — Contract settlement](stage-05-contract-settlement.md)
6. [Stage 06 — Export meter and power](stage-06-export-meter-power.md)
7. [Stage 07 — NAV, decommission and resale](stage-07-nav-decommission-resale.md)
8. [Stage 08 — Observation and alerts](stage-08-observation-alerts.md)
9. [Stage 09 — Failure modes and recovery](stage-09-failure-modes-recovery.md)
10. [Stage 10 — Profit, invariants and repeatability](stage-10-profit-invariants-repeatability.md)

- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Results by gate

| Gate | Result | Basis |
|---|---|---|
| Exposed | Partial | one entry per name, but no `technology` in provider schema (F-01) |
| Reachable | Partial | cash/cap guards real; native conversion blocked by schema |
| Executed | Pass | dispatcher → handler → engine mutation real |
| Effective | Partial | wind uses full 8760 h; season-to-date solar asymmetry remains (F-06) |
| Observable and recoverable | Partial | no due day/floor/condition; `solarMjToday` unadjusted (F-07, F-09) |
| Settled and durable | Partial | meter erased by outage (F-02); grid-down mint (F-03); no lien guard (F-04) |
| Repeatable and economical | Partial | year stamps persist; 8.75-year payback exceeds horizon |

## Top findings

- **F-01 [High]** `input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` omits `technology` (both energy sites).
- **F-02 [High]** `power-system.ts#reportGridOutage` drops export meter state.
- **F-03 [High]** `power-system.ts#settlePowerExport` ignores grid availability.
- **F-04 [High]** export payout bypasses `lienSaleGuard`.
- **F-06 [Medium]** wind uses 8760 h while solar uses season-to-date, so site economics are not comparable.

Wind does **not** use `energyKwhForDay` for generation: the live wind branch is `capacityKw × performanceRatio × 8760 × windMultiplier`. The digester is a separate structure, not a converted field. No runtime success claimed.
