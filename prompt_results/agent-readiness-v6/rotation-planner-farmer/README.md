# Rotation-planner farmer — agent-readiness v6 re-audit

**Overall verdict: Partially functional.**
**Technical support:** Partial — the rotation chain is live from field/zone history through planting fitness, daily management quality and harvest continuous-corn settlement, but the advertised "acceptance" gate is advisory by default, diversity is a readout only, per-field plan amendment has parity/identity defects, and zone history is hidden from the public read surface.
**Economic viability:** Not established. This is a source-only audit; no fixed-seed dispatcher probe and no test suite were run, so no profitability claim is made for seed 1 or any other seed.

## Scope and evidence basis

- Persona: rotation architect — multi-field, multi-season crop sequences that maximise diversity, dodge tight-rotation penalties and keep every field acceptable every year. Not a fertility/pest/market manager.
- Horizon: 365-day crop year, four phases/day (1,460 ticks). Ruleset: single spatial-realism mode (`cellM: 1`, zones on). Opening scenario: standard opening farm (not re-probed).
- Seed: **not consumed**. Per operator constraint, no fixed-seed public-dispatcher probe was run; runtime behavior is **not re-probed**. All current findings are **source-verified** from `src/farmbench` and the permitted `lat.md/` docs (plus root `README.md`/`CHANGELOG.md`). No live model provider and no test command were invoked.
- Evidence labels: **source-verified** = derived from current source/docs; **historical** = prior-audit claim used only as a lead; **committed-artifact** = dated file used as evidence (none relied upon); **runtime-probed** = none in this audit.
- Design-doc intent was formed first from `lat.md/land-water.md`, `crops.md`, `crop-operations.md`, `spatial-realism.md`, `spatial-internals.md`, `scheduler.md`, `tool-*.md`, `lat.md/lat.md`, `provenance-integrity.md`, then verified against source. `lat.md/tests/**` and `lat.md/.cache/**` were excluded; `plans/` and `deferred/` were not read.

## Stage documents (one per prompt §3 stage)

| Stage | File | Stage verdict |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partial |
| 2. Planning | [stage-2-planning.md](stage-2-planning.md) | Partial |
| 3. Acceptance | [stage-3-acceptance.md](stage-3-acceptance.md) | Partial (open High RP-01) |
| 4. Diversity | [stage-4-diversity.md](stage-4-diversity.md) | Partial |
| 5. Penalties | [stage-5-penalties.md](stage-5-penalties.md) | Partial |
| 6. Amendment | [stage-6-amendment.md](stage-6-amendment.md) | Partial |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Partial (economics not established) |

## Cross-cutting

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, positive/negative regressions, and `Resolved since prior audit`.
- [verification.md](verification.md) — gate-by-gate verification, evidence-class ledger, resolved-item re-checks, and limits.

## Findings at a glance

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 1 | RP-01 (prior R-01) |
| Medium | 5 | RP-02, RP-03, RP-04, RP-05, RP-06 |
| Low | 3 | RP-07, RP-08, RP-09 |

Top findings: **RP-01** (rotation acceptance never refuses a tight rotation under the default advisory policy), **RP-05** (acre-weighted zone rotation penalty applied twice from season 2 on zoned fields, field/zone paths disagree), and **RP-03/RP-02** (per-field plan amendment reuses IDs/self-supersedes and the public `record_crop_plan` drops `amend`).
