# Entity readiness audit — fence (`fence`, infrastructure asset, due day 140)

## Overall verdict

**Partially functional.** Technical support: **Partially functional** — registration, the 140-day inspection clock, seeded Night failure, direct repair, field blocking, NAV write-down and a live theft-deterrence service consumer are source-verified; the construct-work-order restoration path, storm damage to the asset, the structured scheduler block and full observation disclosure have gaps. Economic viability: **Not verifiable** by source alone — no fixed-seed 365-day dispatcher run was executed and no runtime success is asserted.

The audited question is whether ONE fence asset is simulated end to end. Current source shows a live loop `register -> inspect -> Night-fail -> field block -> repair -> NAV`. Four advertised capabilities are not fully wired (F-01..F-05), plus schema/helper drift (F-06) and a registration NAV asymmetry (F-07). Source arithmetic can prove a defect; it cannot prove a dispatcher path succeeds.

## Persona and evidence basis

Fixed seed: the inspection tool requires `context.seed` (`tools/registry/infrastructure.ts#inspect_infrastructure_asset`); `runNightAutomations` supplies a seed (default `'farmbench'`, `engine/automation.ts#runNightAutomations`). Ruleset: `standard`. Opening scenario: the canonical opening carries `perimeter_fence` as a `state.structures` row, not an infrastructure asset; a `fence` asset must be registered by the agent. Horizon: 365 days / four phases. **No dispatcher probe, `bun test`, live provider or full check chain was run** (no explicit operator authorization). All current claims are **source-verified**; prior audit files are **historical/committed-artifact** only. Nothing is **runtime-probed**.

- Due day 140: `infrastructure-service.ts#infrastructureDueDay` (`case 'fence': return 140`).
- Registration basis 100,000c: `infrastructure-service.ts#infrastructureRegistrationCostCents`.
- Registration condition 80: `tools/registry/infrastructure.ts#register_infrastructure_asset`.

## Stage index

1. [Stage 01 — Identity, registration and discovery](stage-01-identity-registration-discovery.md)
2. [Stage 02 — Inspection and condition decay](stage-02-inspection-condition-decay.md)
3. [Stage 03 — Night failure and notices](stage-03-night-failure-notices.md)
4. [Stage 04 — Field blocking and work gating](stage-04-field-blocking-work-gating.md)
5. [Stage 05 — Build, repair and condition restoration](stage-05-build-repair-condition-restoration.md)
6. [Stage 06 — Interaction with the enterprise it serves](stage-06-enterprise-service-interaction.md)
7. [Stage 07 — Storm, flood and weather damage](stage-07-storm-flood-weather-damage.md)
8. [Stage 08 — Observation and alerts](stage-08-observation-alerts.md)
9. [Stage 09 — NAV, write-down and scoring](stage-09-nav-write-down-scoring.md)
10. [Stage 10 — Failure modes and recovery](stage-10-failure-modes-recovery.md)
11. [Stage 11 — Profit, invariants and repeatability](stage-11-profit-invariants-repeatability.md)

- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Results by gate (summary)

| Gate | Result | Basis (all source-verified) |
|---|---|---|
| Exposed | Pass with drift | One provider-visible entry per tool; engine-derived due day/cost; fallback schema over-advertises ignored keys (F-06) |
| Reachable | Pass | Phase `M/A/E` / `*`, cash gate, seed from dispatcher context; no hidden prerequisite |
| Executed | Partial | Direct handlers and Night caller live; construct-work-order path not reachable for a non-structure asset (F-01) |
| Effective | Partial | Theft-deterrence consumer live; storm damage to asset unwired (F-02); scheduler hides cause (F-03) |
| Observable and recoverable | Partial | Status tool rich; observation view omits assets and notice enabling map incomplete (F-04) |
| Settled and durable | Partial | Single NAV aggregator + ledger + invariants live; divergent uncalled helper (F-06); opening NAV asymmetry (F-07) |
| Repeatable and economical | Not verifiable | State persistence source-verified; no runtime season executed |

## Ranked findings

- **F-01 [High]** `construct` work orders cannot restore this asset through the normal order path
- **F-02 [High]** storm damage reaches structures/machines but not this infrastructure asset
- **F-03 [Medium]** scheduler field-block pause reports a generic weather reason, not the named asset
- **F-04 [Medium]** observation view omits infrastructure assets; due/kind notices have no enabling tool
- **F-05 [Medium]** `protect_flood_assets` refuses infrastructure asset ids
- **F-07 [Medium]** registration at 80% condition creates an immediate NAV/cash asymmetry
- **F-06 [Low]** schema over-advertisement and stale/divergent helpers

Re-verification on current source: **no prior finding is fixed**. All seven remain source-verified. Prior line-number citations and the `field-work.ts` consumer path are documentation drift only; the live field-work consumer is `tools/registry/field-work-irrigation-gates.ts`.

Evidence labels used: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. Stage documents carry the TOOL_REGISTRY -> schema -> availability -> handler -> engine mutation -> Night/observation -> NAV -> invariants trace and an evidence matrix.
