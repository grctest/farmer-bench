# neighbour orchard (Orchard Ridge) — FarmBench individual-entity audit

Static audit for `prompts/plan-prompt/workers-16-neighbour-orchard.md`, re-derived from current source on 2026-12-30. The workspace was being edited concurrently during this pass (`src/farmbench/tools/work-order-label-checks.ts` and `src/farmbench/engine/crop-interventions.ts` changed at 01:36 UTC); findings below reflect the source snapshot whose hashes are recorded in [verification.md](verification.md).

## Verdict (after implementation, 2026-12-31)

**Functional** — all twelve audit findings (OR-01..OR-12) are implemented and verified with
targeted `bun test` evidence. The equipment lend/return loop is bounded (`LOAN_COOLDOWN`,
one-shot return credit), a borrow delivers a machine, neighbour trade quotes carry a spread
and a once-per-day standing rule, drift selection is wind-aware, `get_drift_risk` accepts
`bufferM`, `get_reputation` resolves a bare neighbour id, the observation `community` type
matches its runtime payload, the community mutation schemas are narrow, and
`neighbourReputationKey` has one authority. See the "Implementation status" section of
[findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

The audit facts below are the original 2026-12-30 static pass and are kept intact as the
baseline record.

## Verdict (original audit, 2026-12-30)

**Partially functional** (source-verified).

- **Technical support: Partially functional.** The `neighbour-orchard` catalog entity, its persisted state, discovery, trade pricing, complaint chain, observation and NAV settlement all exist and trace end to end. However, three source-proven defects in the same community tool group break the claimed loop: an unbounded equipment lend/return money-and-standing mint, a "borrow" action that charges cash and delivers no machine, and drift-risk/label geometry that ignores the sprayed field or reads wind 180° backwards. A bare-id `get_reputation` also returns a fabricated neutral score.
- **Economic result: Not verifiable.** No fixed-seed 365-day public-dispatcher probe was run (no operator authorization), so no runtime profitability, cash/NAV reconciliation or terminal-state claim is made. Source-derived arithmetic is stated where it proves an impossibility or an exploit; it is not a runtime result.

## Run parameters for any evidence used

- Seed: `neighbour-orchard-audit-20261230` (fixed for source arithmetic; no dispatcher call).
- Ruleset: `standard` (`configId: 'standard'`).
- Opening scenario: `src/farmbench/engine/scenario.ts#buildStartingState` standard opening, which seeds the catalog neighbours and the mirrored reputation keys.
- Horizon: 365 days / 4 phases per day / 1,460 ticks.
- Runtime probes: **none** in the original static pass. The implementation pass added
  `tests/unit/entity-readiness/neighbour-orchard-readiness.test.ts` (16 tests) and re-ran
  targeted `bun test` files listed in [verification.md](verification.md).

## Evidence classes used

- **source-verified** — read directly from the current tree snapshot (line/symbol cited).
- **committed-artifact** — checked-in test or report content used only as intent/context, not as proof of current runtime behaviour.
- **historical** — the 2026-12-28 report.
- **runtime-probed** — never used in this pass.

## Report contents

- [verification.md](verification.md) — anchors, file hashes, static registry introspection and what was not verified.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and positive/negative regression scenarios.
- [01-exposed.md](01-exposed.md) — identity, catalog and registration/schema exposure.
- [02-reachable.md](02-reachable.md) — discovery and reachable interaction paths.
- [03-executed.md](03-executed.md) — standing, pricing, spatial, complaint and Night execution.
- [04-effective.md](04-effective.md) — evidenced effects on price, terms, safety gates and economics.
- [05-observable-recoverable.md](05-observable-recoverable.md) — observation, alerts, rejection codes and recovery.
- [06-settled-durable.md](06-settled-durable.md) — ledger, NAV, invariants, persistence and reload.
- [07-repeatable-economical.md](07-repeatable-economical.md) — second-season persistence, guard paths and economics.

## Scope

Single stakeholder: `neighbour-orchard` (`neighbour-orchard`, "Orchard Ridge", `kind: farm`, 45 acres pumpkin, 1.2 km east, `sensitive_crop: true`, `water_body: false`, opening standing 50). Crops, fields, sprayers and leases appear only where an orchard interaction depends on them. Worker home life is out of scope; workers are working capacity only.
