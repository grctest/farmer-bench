# Elevator buyer — FarmBench individual-entity audit

Audit of the `COUNTERPARTY.elevator` / `spot_elevator` ("Local elevator spot") buyer counterparty as a **working sale outlet only**. Home life, family, housing, off-duty time and social relationships with buyer staff are explicitly out of scope (prompt §5); the missing named buyer person ID is in scope because prompt §3 stage 1 requires it.

## Audit frame

- Seed: **1 declared, not executed** (source-only audit; no dispatcher probe authorised). No runtime-probed claim is made.
- Ruleset: `standard` (default per root `README.md`); `--ruleset realism_v1` not exercised.
- Opening scenario: `src/farmbench/engine/scenario.ts#createScenarioState`, standard opening; reputation pre-seeded with all `COUNTERPARTY` keys at `scenario.ts:525-528`.
- Horizon: 365 crop days / 1460 ticks (`src/farmbench/core/time.ts` canonical year; `runTick` advances one phase per call).
- Evidence labels used throughout: **source-verified** (current `src/` read this audit), **committed-artifact** (dated file, e.g. `docs/reference/scripted-year-baseline.json`, `CHANGELOG.md`), **historical** (prior audit folders, IDs/probes only), **runtime-probed** (none in this audit).
- Status sources: current implementation map only (`lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`) plus all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`. `plans/` and `deferred/` were not used for status. Prior audits were consulted only to preserve IDs and suggest probes, never to establish current status.

## Verdicts

| Dimension | Result |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially supported** — haul booking, handling fee, grading/dockage/shrink, settlement cash and reputation are wired end to end through the dispatcher, but gate parity, ticket authority/durability, named identity, hours, slot contention and observation have material gaps. |
| Economic viability | **Not verifiable from source alone** — no runtime probe authorised. Published baseline is seed-dependent (committed artifact: `README.md:3`, `docs/reference/scripted-year-baseline.json`); entity-specific profitability is not established. |

## Findings

Counts: **Critical 0 · High 3 · Medium 4 · Low 5** (12 total). See `findings-and-fixes.md`.

Top findings: `EB-01` (wet-grain gate bypass via `settle_elevator`), `EB-02` (settlement ticket not authoritative/durable/reconciled), `EB-03` (no named buyer person; negotiation key disconnected from elevator reputation), `EB-04` (operating hours / delivery slots not enforced on spot deliveries), `EB-05` (NPC slot contention cosmetic and slots regenerated each tick).

## Stage index

| Stage | Document | Stage verdict |
|---|---|---|
| 1 Identity, role and reachability | `stage-1-identity-reachability.md` | Partially functional |
| 2 Best/worst relations and sale assignment | `stage-2-relations-assignment.md` | Partially functional |
| 3 Standing as gating credential | `stage-3-standing-reputation.md` | Partially functional |
| 4 Operating hours, slots, capacity | `stage-4-hours-slots-capacity.md` | Partially functional |
| 5 Task assignment, review, delegation | `stage-5-assignment-rollback.md` | Partially functional |
| 6 Payroll analogue: receipt/payment | `stage-6-settlement-payment.md` | Partially functional |
| 7 Safety/compliance: moisture/dock/grade | `stage-7-quality-gates.md` | Partially functional |
| 8 Performance, coaching, autonomy | `stage-8-performance-coaching.md` | Partially functional |
| 9 Haul queues and contested slots | `stage-9-haul-queue.md` | Partially functional |
| 10 Co-op/neighbour/grading parity | `stage-10-cross-outlet-parity.md` | Partially functional |
| 11 Failure modes | `stage-11-failure-modes.md` | Partially functional |
| 12 Economics, invariants, repeatability | `stage-12-economics-repeatability.md` | Partially functional (economics not verifiable) |
| 13 Slot/ticket durability across ticks | `stage-13-durability.md` | Partially functional |

Supporting documents: `findings-and-fixes.md`, `verification.md`.
