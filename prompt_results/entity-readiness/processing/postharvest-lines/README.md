# Postharvest lines — individual-entity readiness audit

- **Prompt:** `prompts/plan-prompt/processing-06-postharvest-lines.md`
- **Entity:** the `wash_pack / hydro_cooler / forced_air_cooler / grader_sizer` postharvest line (plus the sibling `flower_grading` bench where it shares the same engine). Boundaries: `MAX_POSTHARVEST_LINES = 8`, `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7`.
- **Method:** source-first static audit of the current tree. **No `bun test`, no check chain, no live model/provider, no fixed-seed dispatcher probe** (none authorized). Runtime behavior was **not re-probed**; every claim below is `[source-verified]` against the cited file/symbol, `[committed-artifact]` where it restates a `lat.md` design statement, or `[historical]` where it records a prior-audit lead. No claim is `[runtime-probed]`.
- **Persona / evidence frame (recorded, not executed):** fixed seed `1`, `standard` ruleset, default opening scenario, 365-day horizon (1,460 ticks). No dispatcher call was made with this frame; it is the frame any future positive/negative regression would use.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The end-to-end chain is present and source-wired: build/capital → NAV structure, real raw-lot intake with trim/grade/premium and collision-checked `-GRADED` minting, Night shelf-life write-down, engine-controlled sale gates at every outlet, status/observation/alerts, tick invariants. Two High defects break the "specific, non-destructive, recoverable" failure promise (`ALREADY_GRADED` and `INVALID_UNIT` are unregistered result codes → dispatcher `HARNESS_ERROR`; the `decommission_postharvest_line` recovery tool named by the structure-sale guard does not exist).
- **Economic result: Not verifiable.** No 365-day run was executed; economics were not runtime-probed. Independently, `[source-verified]` the line credits the value premium to `other_income` at processing time (before any sale), so income/NAV rise pre-sale and a 0.6 spoilage haircut reverses only part of the booked value.

## Findings at a glance

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 2 | PH-A1, PH-A2 |
| Medium | 2 | PH-A3, PH-A4 |
| Low | 3 | PH-A5, PH-A6, PH-A7 |

See [findings-and-fixes.md](findings-and-fixes.md) for exact file/symbol fixes and positive/negative regression scenarios, including a **Resolved since prior audit** section.

## Stage documents (one per prompt section 3 stage)

1. [Stage 1 — Identity and line profile](stage-01-identity-and-line-profile.md)
2. [Stage 2 — Build and capital](stage-02-build-and-capital.md)
3. [Stage 3 — Batch processing and lot minting](stage-03-batch-processing-and-lot-minting.md)
4. [Stage 4 — Shelf life and spoilage](stage-04-shelf-life-and-spoilage.md)
5. [Stage 5 — Sale gate and price authority](stage-05-sale-gate-and-price-authority.md)
6. [Stage 6 — Postharvest interaction](stage-06-postharvest-interaction.md)
7. [Stage 7 — Observation and alerts](stage-07-observation-and-alerts.md)
8. [Stage 8 — Failure modes and recovery](stage-08-failure-modes-and-recovery.md)
9. [Stage 9 — Profit, invariants and repeatability](stage-09-profit-invariants-and-repeatability.md)

## Verification

[verification.md](verification.md) — method, source files inspected, evidence labels and explicit limits.

> This folder was re-run deliberately. The prior folder files (`stages.md` and earlier `F-01..F-04` text) are **historical leads only** and are superseded by these per-stage documents; none of their claims were used to establish current status.
