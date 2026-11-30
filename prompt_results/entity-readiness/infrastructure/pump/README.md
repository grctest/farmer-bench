# Entity readiness audit — pump (`pump`, infrastructure asset, due day 110)
## Renewal verdict (current source, 2026-11-30)

**Overall: Partially functional.** Core gap: F-OBS — F-OBS [Low] Infrastructure observation projection still omits an assets array; F-ECON — F-ECON [Low] No fixed-seed entity-level economics evidence

Renewed 2026-11-30 by direct `src/farmbench/` reads only; no runtime provider, dispatcher probe, `bun test` or full suite was run. The stage index below is unchanged.

## Overall verdict

**Partially functional.** Technical support: **Partially functional**. Economic viability: **Not verifiable by source alone; no fixed-seed 365-day dispatcher run**.

Current source registers, inspects, night-fails, field-blocks, repairs, water-serves, writes down and settles one pump. The scheduler field-block finding from the prior pack is fixed; six findings remain.

## Persona and evidence basis

Fixed seed: `farmbench` (the `automation.ts` default used by `runNightAutomations`); ruleset: `standard`; opening scenario: canonical opening state; horizon: 365 days / four phases. **No dispatcher probe, `bun test`, live provider or check chain was run** (no operator authorization). Design-doc reads (`lat.md/*.md`, `README.md`, `CHANGELOG.md`) and direct `src/` reads dated 2026-11-28 are **source-verified**; prior audit packs are **historical/committed-artifact**; nothing is **runtime-probed**. Source-derived arithmetic can prove a defect or impossibility, never dispatcher success or entity profitability.

Key confirmations: due day 110 (`infrastructure-service.ts#infrastructureDueDay`); live stock-water consumer (`water-operations.ts#waterSystemStatus`); bounds 1–365 / 0–100 / ≤100 (`assertInfrastructureState`).

## Stage index

[Stage 1 — Identity, registration and discovery](stage-01-identity-registration-discovery.md) · [Stage 2 — Inspection and condition decay](stage-02-inspection-condition-decay.md) · [Stage 3 — Night failure and notices](stage-03-night-failure-notices.md) · [Stage 4 — Field blocking and work gating](stage-04-field-blocking-work-gating.md) · [Stage 5 — Build, repair and condition restoration](stage-05-build-repair-condition-restoration.md) · [Stage 6 — Interaction with the enterprise it serves](stage-06-enterprise-service-interaction.md) · [Stage 7 — Storm, flood and weather damage](stage-07-storm-flood-weather-damage.md) · [Stage 8 — Observation and alerts](stage-08-observation-alerts.md) · [Stage 9 — NAV, write-down and scoring](stage-09-nav-write-down-scoring.md) · [Stage 10 — Failure modes and recovery](stage-10-failure-modes-recovery.md) · [Stage 11 — Profit, invariants and repeatability](stage-11-profit-invariants-repeatability.md) · [Findings](findings-and-fixes.md) · [Verification](verification.md)

## Gate summary

| Gate | Result | Basis (source-verified) |
|---|---|---|
| Exposed | Pass with drift | one entry per tool; ignored caller keys echoed (F-06) |
| Reachable | Pass | phase/cash/seed gates; status discloses water service |
| Executed | Partial | direct handlers + Night live; construct work-order path unreachable (F-01) |
| Effective | Partial | water consumer live; storm unwired (F-02) |
| Observable/recoverable | Partial | status rich; observation + notice map gaps (F-04) |
| Settled/durable | Partial | single NAV aggregator; opening asymmetry (F-07) |
| Repeatable/economical | Not verifiable | persistence source-verified; no runtime season |

## Ranked findings

- **F-01 [High]** construct work orders cannot restore this asset
- **F-02 [High]** storm damage never reaches this asset
- **F-04 [Medium]** observation omits assets; two notice codes lack an enabling tool
- **F-05 [Medium]** `protect_flood_assets` refuses infrastructure asset ids
- **F-07 [Medium]** registration at condition 80 creates a cash/NAV asymmetry
- **F-06 [Low]** schema over-advertisement and divergent/dead helpers

## Now-fixed items (no longer reproduce on current source)

- **F-03 — RESOLVED:** scheduler now emits the infrastructure field gate code, failed ids/kinds and `repair_infrastructure_asset` (`scheduler/index.ts` 826-862)

**Count:** 6 active finding(s); 1 resolved since the prior pack.
