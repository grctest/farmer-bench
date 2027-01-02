# Freezing line — FarmBench individual-entity audit

Audit of the **`freezing`** processing/postharvest line (`Freezing`, 5,600,000¢ capital, 300 kg/day,
0.97 yield, 180-day shelf life, 1,500¢/kg) for agentic readiness.

Prompt: `prompts/plan-prompt/processing-04-freezing-line.md`.
Re-derived from current source on 2026-12-29.

## Verdict

**Implemented and verified (2026-01-02)** — the build → batch → shelf-life → sale → NAV loop
is implemented end to end for `freezing`, and all 13 findings from the original audit are now
enforced and covered by tests. The original source audit (2026-12-29) rated the line
**Partially functional**; every correctness gate it flagged (line high-water persistence,
outlet grade parity, batch idempotency, lot selection, structure-condition gate, stale deadline
mirrors, expiry-day disposal, recovery-tool mapping, ignored-quantity reporting, specialty
redirect, cold-storage shelf life, post-harvest high-water, calibration band) now passes.

- Technical support: core loop present end to end; 13 findings (1 High, 5 Medium, 7 Low) all
  closed — see [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-01-02).
- Economic result: **source-derived arithmetic and test-verified** — positive contribution
  margin at the register price, payback ≈ 23 days at full capacity, and the
  `PROCESSING_LINES` contribution band is asserted in the regression suite; no fixed-seed
  entity-profitability run was made.

## Persona and probe parameters (recorded; no runtime probe executed)

| Parameter | Value | Evidence class |
|---|---|---|
| Seed | `1` (fixed) | recorded, not run |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts:236`) | source-verified |
| Opening scenario | `standard` (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`) | source-verified |
| Horizon | 365 days (1,460 ticks, 4 phases/day) | source-verified |
| Runtime probe | **not executed** (no explicit operator authorization) | — |

## Evidence classes

- `source-verified` — read directly from current `src/` and `lat.md/`.
- `source-derived arithmetic` — computed from published engine constants and catalog data.
- No `runtime-probed` or `committed-artifact` evidence was produced for this pass.

## Report contents

- [stages.md](stages.md) — stage-by-stage gate summary
- [stage-01-identity.md](stage-01-identity.md)
- [stage-02-build.md](stage-02-build.md)
- [stage-03-batch.md](stage-03-batch.md)
- [stage-04-spoilage.md](stage-04-spoilage.md)
- [stage-05-sale-gate.md](stage-05-sale-gate.md)
- [stage-06-postharvest.md](stage-06-postharvest.md)
- [stage-07-observation.md](stage-07-observation.md)
- [stage-08-failures.md](stage-08-failures.md)
- [stage-09-profit.md](stage-09-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Started at `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, followed the value-added tool
  group, the engine helpers, the Night caller (`labor-system.ts`), observation, ledger/NAV,
  and the invariant hub.
- Verified every named symbol in the prompt against the current tree (see
  [verification.md](verification.md)).
- No source, test, catalog, config or `lat.md/` file was modified.

## Implementation pass (2026-01-02)

All 13 findings are closed. The freezing-line regression suite
`tests/unit/entity-readiness/processing-freezing-line.test.ts` verifies FRZ-01, FRZ-02, FRZ-03,
FRZ-04, FRZ-05, FRZ-06, FRZ-07, FRZ-08, FRZ-09 and FRZ-13 end to end; FRZ-10 and FRZ-11 are
verified by `tests/unit/engine/agent-readiness-v6-value-added-direct-marketing.test.ts` and
FRZ-12 by `tests/unit/engine/structure-line-lifecycle.test.ts`. See the “Implementation status”
section of [findings-and-fixes.md](findings-and-fixes.md) for per-finding files, symbols,
evidence and the exact command results.
