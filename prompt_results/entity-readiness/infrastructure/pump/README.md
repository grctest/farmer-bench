# Entity readiness audit — pump (`pump`, infrastructure asset, due day 110)

## Overall verdict

**Partially functional.** Technical support: **Partially functional** — registration, 110-day inspection, seeded Night failure, direct repair, field blocking, NAV write-down and a live stock-water service consumer are source-verified; construct-work-order restoration, storm damage, the structured scheduler block and observation disclosure have gaps. Economic viability: **Not verifiable** by source alone; no fixed-seed 365-day dispatcher run was executed.

The audited question is whether ONE pump asset is simulated end to end. Current source shows `register -> inspect -> Night-fail -> field block -> repair -> NAV`, plus a live water-service consumer (`water-operations.ts#waterSystemStatus`).

## Persona and evidence basis

Fixed seed: `inspect_infrastructure_asset` requires `context.seed`; `runNightAutomations` supplies a seed (`automation.ts`, default `'farmbench'`). Ruleset: `standard`. Opening scenario: canonical opening has a `water_system` structure but no `pump` infrastructure asset; the agent registers one on an irrigated field. Horizon: 365 days / four phases. **No dispatcher probe, `bun test`, live provider or check chain was run** (no operator authorization). Current claims are **source-verified**; prior packs **historical/committed-artifact**; nothing **runtime-probed**.

- Due day 110: `infrastructure-service.ts#infrastructureDueDay` (`case 'pump': return 110`).
- Basis 100,000c; registration condition 80 (same as other kinds).
- Water service: `get_infrastructure_status` adds `waterServiceAvailable` for `pump`/`well` (`infrastructure.ts` lines 363-369).

## Stage index

1. [01 Identity/registration/discovery](stage-01-identity-registration-discovery.md) · 2. [02 Inspection/decay](stage-02-inspection-condition-decay.md) · 3. [03 Night failure/notices](stage-03-night-failure-notices.md) · 4. [04 Field blocking](stage-04-field-blocking-work-gating.md) · 5. [05 Repair/restoration](stage-05-build-repair-condition-restoration.md) · 6. [06 Enterprise service interaction](stage-06-enterprise-service-interaction.md) · 7. [07 Storm/flood/weather](stage-07-storm-flood-weather-damage.md) · 8. [08 Observation/alerts](stage-08-observation-alerts.md) · 9. [09 NAV/write-down](stage-09-nav-write-down-scoring.md) · 10. [10 Failure modes](stage-10-failure-modes-recovery.md) · 11. [11 Profit/invariants](stage-11-profit-invariants-repeatability.md) · [Findings](findings-and-fixes.md) · [Verification](verification.md)

## Gate summary

| Gate | Result | Basis (source-verified) |
|---|---|---|
| Exposed | Pass with drift | One entry per tool; engine-derived due/cost; fallback over-advertisement (F-06) |
| Reachable | Pass | Phase/cash/seed gates; water status disclosed |
| Executed | Partial | Direct handlers + Night live; construct work-order path unreachable (F-01) |
| Effective | Partial | Water consumer live; storm unwired (F-02); scheduler hides cause (F-03) |
| Observable/recoverable | Partial | Status tool rich; observation + notice map incomplete (F-04) |
| Settled/durable | Partial | Single NAV aggregator; divergent helper (F-06); opening asymmetry (F-07) |
| Repeatable/economical | Not verifiable | Persistence source-verified; no runtime season |

## Ranked findings

- **F-01 [High]** construct work orders cannot restore this asset through the normal order path
- **F-02 [High]** storm damage never reaches this asset
- **F-03 [Medium]** scheduler field-block pause hides the failed asset
- **F-04 [Medium]** observation omits assets; due/kind notices lack an enabling tool
- **F-05 [Medium]** `protect_flood_assets` refuses infrastructure asset ids
- **F-07 [Medium]** registration at 80% creates an opening NAV/cash asymmetry
- **F-06 [Low]** schema over-advertisement and divergent/dead helpers

**Now-fixed items: none.** All seven prior findings remain present on current source. The live field-work consumer is `tools/registry/field-work-irrigation-gates.ts` (prior pack cited `field-work.ts`) — documentation drift only.
