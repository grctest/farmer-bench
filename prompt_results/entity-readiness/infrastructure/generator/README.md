# Entity readiness audit — generator (`generator`, infrastructure)

## Overall verdict

**Partially functional.** Technical support: **Partially functional** (registration, inspection, seeded Night failure, repair and NAV are source-verified; construct-based restoration, storm damage to the asset, the structured scheduler block and full observation disclosure have gaps). Economic viability: **Not verifiable** by source alone — no fixed-seed 365-day dispatcher run was executed, and no runtime claim is made.

The audited question is whether ONE generator asset is simulated end to end. Source verification shows a live loop for register -> inspect -> Night-fail -> field block -> repair -> NAV, plus a live service consumer for this kind (backup power for automation and critical loads). Four advertised capabilities are not fully wired for this kind (see findings). Source-derived arithmetic cannot prove a dispatcher path succeeds, so no runtime success is asserted.

## Persona and evidence basis

Fixed seed: run seed is required by `inspect_infrastructure_asset` (tools/registry/infrastructure.ts:199-205) and supplied to `advanceInfrastructureNight` by `runNightAutomations` (automation.ts:374-385, default `'farmbench'`). Ruleset: `standard`. Opening scenario: canonical opening registers only structures (scenario.ts:83-130; `perimeter_fence` is a structure, not an infrastructure asset) — the generator asset must be registered by the agent. Horizon: 365 days / four phases. **No dispatcher probe, `bun test`, live model provider or full check chain was run.** All behavioral claims are **source-verified**; committed artifacts are treated as dated evidence only, never as proof of today's source behavior. No claim is **runtime-probed**.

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

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | one provider-visible entry per tool; engine-derived due day; required args declared |
| Reachable | Pass | phase `M/A/E` / `*`, cash gate, no hidden prerequisite; seed from dispatcher context |
| Executed | Partial | direct handlers and Night caller live; construct work-order path not reachable for this kind |
| Effective | Partial | generic field block + service consumer live; storm damage and structured gate incomplete |
| Observable and recoverable | Partial | status tool rich; observation view omits assets; due/kind notices lack enabling-tool map |
| Settled and durable | Partial | single NAV bucket, ledger and invariants live; divergent unused NAV helper |
| Repeatable and economical | Not verifiable | state persists across year boundary in source; no runtime season executed |

## Top findings

(F-G1 applies only to the generator entity; the four infrastructure entities share F-01..F-05.)

- **F-01 [High]** `construct` work orders cannot restore this asset through the normal order path
- **F-02 [High]** Storm damage reaches structures/machines but not this infrastructure asset
- **F-03 [Medium]** Scheduler field-block pause reports a generic weather reason, not the named asset
- **F-04 [Medium]** Observation view omits infrastructure assets; due/kind notices have no enabling tool
- **F-05 [Medium]** `protect_flood_assets` rejects infrastructure asset ids
- **F-G1 [Medium]** (generator only) registering the infrastructure generator does not create power capacity/fuel

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. Stage documents carry the full TOOL_REGISTRY -> schema -> availability -> handler -> engine mutation -> Night/observation -> NAV -> invariants trace.
