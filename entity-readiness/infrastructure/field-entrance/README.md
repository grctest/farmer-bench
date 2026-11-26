# Entity readiness audit — field entrance (`field_entrance`, infrastructure)

## Overall verdict

**Partially functional.** Technical support: **Partially functional**. Economic viability: **Not verifiable** (source-only; no modeled benefit seam for this kind and no runtime season was executed).

The registered lifecycle (register → inspect → seeded Night failure → generic field/pasture block → direct repair) is source-verified and bounded by invariants. Four advertised capabilities are not implemented for this kind: construct-based condition restoration, storm/flood damage to the asset, an entity-specific service consumer, and a NAV asset bucket/write-down. A source-only audit must not claim runtime success.

## Persona and evidence basis

Fixed seed: a run seed is required by `inspect_infrastructure_asset` and supplied to `advanceInfrastructureNight` by `runNightAutomations` (default `'farmbench'`). Ruleset: `standard`. Opening scenario: canonical opening, which registers only `grain_bin` and `silo`; `field_entrance` must be registered by the agent. Horizon: 365 days / 4 phases. No dispatcher probe, `bun test`, live provider or full check chain was run, so all behavioral claims are **source-verified** or **committed-artifact**; no claim is **runtime-probed**.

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
| Exposed | Pass | one provider-visible entry per tool; generated closed fallback schema |
| Reachable | Pass | phase `M/A/E`/`*`, cash gate, no prerequisite; seed supplied by dispatcher context |
| Executed | Pass | dispatcher validation/normalization/idempotency → real handler; Night caller live |
| Effective | Partial | generic field/pasture block live; entity-specific service absent (pump partial) |
| Observable and recoverable | Partial | raw status + failed notice hint; no overdue days or due-notice hint |
| Settled and durable | Partial | ledger cash and invariants durable; no NAV bucket for this asset |
| Repeatable and economical | Partial | state persists; year-boundary overdue bug; economics not verifiable |

## Top findings

- **F-01 [High]** `construct` work orders cannot restore any of these assets
- **F-02 [High]** Storm/flood damage never reaches these infrastructure assets
- **F-03 [High]** No NAV bucket for these assets; registration is a sunk NAV loss and failure/repair do not write NAV down or restore it
- **F-04 [High]** No live consumer of this asset condition for its advertised service
- **F-05 [Medium]** Overdue days do not accumulate across a year boundary for a never-inspected asset at Night

Evidence labels used in the stage documents: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. Stage documents contain the full TOOL_REGISTRY → schema → availability → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants trace.
