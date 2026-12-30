# Freezing line — FarmBench individual-entity audit

Audit of the **`freezing`** processing/postharvest line (`Freezing`, 5,600,000¢ capital, 300 kg/day,
0.97 yield, 180-day shelf life, 1,500¢/kg) for agentic readiness.

Prompt: `prompts/plan-prompt/processing-04-freezing-line.md`.
Re-derived from current source on 2026-12-29.

## Verdict

**Partially functional** — source-verified: the build → batch → shelf-life → sale → NAV loop is
implemented end to end for `freezing`, but several correctness gates do not pass (idempotency,
lot selector, a persisted high-water mark dropped during batch processing, outlet grade parity,
line-condition gate, stale deadline mirrors). Runtime behaviour was **not re-probed**.

- Technical support: core loop present end to end in current source; 13 findings (1 High,
  5 Medium, 7 Low) — see [findings-and-fixes.md](findings-and-fixes.md).
- Economic result: **source-derived arithmetic only** — positive contribution margin at the
  register price, payback ≈ 23 days at full capacity; neither a fixed-seed run nor an
  entity-profitability claim was made.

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
