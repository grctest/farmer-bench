# Entity readiness audit — gate (`gate`, infrastructure asset, due day 140)

## Overall verdict

**Partially functional.** Technical support: **Partially functional** — registration, the 140-day inspection clock, seeded Night failure, direct repair, field blocking, NAV write-down and a live theft-deterrence service consumer are source-verified; construct-work-order restoration, storm damage to the asset, the structured scheduler block and full observation disclosure have gaps. Economic viability: **Not verifiable** by source alone; no fixed-seed 365-day dispatcher run was executed and no runtime success is asserted.

The audited question is whether ONE gate asset is simulated end to end. Current source shows a live loop `register -> inspect -> Night-fail -> field block -> repair -> NAV`. Four advertised capabilities are not fully wired (F-01..F-05), plus schema/helper drift (F-06) and an opening NAV asymmetry (F-07).

## Persona and evidence basis

Fixed seed: `inspect_infrastructure_asset` requires `context.seed` (`tools/registry/infrastructure.ts`); `runNightAutomations` supplies a seed (default `'farmbench'`, `engine/automation.ts`). Ruleset: `standard`. Opening scenario: canonical opening has `perimeter_fence`/structures but no `gate` infrastructure asset; the agent registers one. Horizon: 365 days / four phases. **No dispatcher probe, `bun test`, live provider or check chain was run** (no explicit operator authorization). All current claims are **source-verified**; prior packs are **historical/committed-artifact**; nothing is **runtime-probed**.

- Due day 140: `infrastructure-service.ts#infrastructureDueDay` (`case 'gate': return 140`).
- Basis 100,000c: `infrastructure-service.ts#infrastructureRegistrationCostCents`.
- Registration condition 80: `tools/registry/infrastructure.ts#register_infrastructure_asset`.

## Stage index

1. [01 Identity/registration/discovery](stage-01-identity-registration-discovery.md)
2. [02 Inspection and condition decay](stage-02-inspection-condition-decay.md)
3. [03 Night failure and notices](stage-03-night-failure-notices.md)
4. [04 Field blocking and work gating](stage-04-field-blocking-work-gating.md)
5. [05 Build, repair and restoration](stage-05-build-repair-condition-restoration.md)
6. [06 Enterprise service interaction](stage-06-enterprise-service-interaction.md)
7. [07 Storm, flood and weather damage](stage-07-storm-flood-weather-damage.md)
8. [08 Observation and alerts](stage-08-observation-alerts.md)
9. [09 NAV, write-down and scoring](stage-09-nav-write-down-scoring.md)
10. [10 Failure modes and recovery](stage-10-failure-modes-recovery.md)
11. [11 Profit, invariants and repeatability](stage-11-profit-invariants-repeatability.md)
- [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md)

## Gate summary

| Gate | Result | Basis (source-verified) |
|---|---|---|
| Exposed | Pass with drift | Single provider-visible entry; engine-derived due/cost; fallback schema over-advertises ignored keys (F-06) |
| Reachable | Pass | Phase/cash/seed gates; no hidden prerequisite |
| Executed | Partial | Direct handlers + Night live; construct work-order path unreachable (F-01) |
| Effective | Partial | Theft consumer live; storm unwired (F-02); scheduler hides cause (F-03) |
| Observable/recoverable | Partial | Status tool rich; observation + notice map incomplete (F-04) |
| Settled/durable | Partial | Single NAV aggregator; divergent helper (F-06); opening asymmetry (F-07) |
| Repeatable/economical | Not verifiable | State persistence source-verified; no runtime season |

## Ranked findings

- **F-01 [High]** construct work orders cannot restore this asset through the normal order path
- **F-02 [High]** storm damage never reaches this asset (live caller omits asset ids)
- **F-03 [Medium]** scheduler field-block pause hides the failed asset
- **F-04 [Medium]** observation omits assets; due/kind notices lack an enabling tool
- **F-05 [Medium]** `protect_flood_assets` refuses infrastructure asset ids
- **F-07 [Medium]** registration at 80% condition creates an opening NAV/cash asymmetry
- **F-06 [Low]** schema over-advertisement and divergent/dead helpers

**Now-fixed items: none.** All seven prior findings were re-derived from current source and remain present. The live field-work consumer is `tools/registry/field-work-irrigation-gates.ts` (prior pack cited `field-work.ts`) — documentation drift, not a fix.
