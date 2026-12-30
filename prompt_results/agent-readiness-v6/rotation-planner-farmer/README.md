# Prompt: The rotation-planner farmer — agentic readiness audit

Audit prompt: `prompts/scenario-prompts/89-rotation-planner-farmer.md`.
Re-derived from the current tree on 2026-12-29 (source-first; no `bun test`, no
check chain, no live model provider, no fixed-seed dispatcher probe).

## Verdict

**Partially functional** (technical). The rotation mechanics exist and are live
in the engine, but the planner's public surface has blocking and parity defects,
and the advisory-by-default acceptance gate never refuses a planting. Runtime
365-day behaviour was **not** re-probed, so no runtime success is claimed.

- **Technical support:** partial. `rotationAcceptance` is advisory by default
  and the one strict gate is unreachable through the closed `plant_field`
  schema; per-zone history is hidden; the zoned harvest skips the continuous-corn
  ceiling; rotation pressure is charged in two channels; crop-plan amendment is
  broken by colliding plan ids. Zero-consumer helpers remain (`rotationPenaltyForZone`,
  `withPlantingHistoryQuality`, `zoneStandPlanterParity`).
- **Economic result:** not established. No fixed-seed 365-day run was executed.
  Source evidence shows diversity has **no** economic effect and the crop plan is
  assumption-only, so any rotation-planner edge comes solely from avoiding the
  rotation penalty channels described in `stage-5-penalties.md`.

## Baseline recorded for this audit (not executed)

| Field | Value |
|---|---|
| Seed | `1` (declared for a future probe; not run) |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | `standard` (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 4 phases per day (the recorded four-season crop window) |

## Evidence classes used

- **source-verified** — read from current `src/` (and pure exported-function
  evaluation of schemas/pure helpers, with no simulation or dispatcher run).
- **committed-artifact** — not relied on except as leads.
- **runtime-probed** — none in this pass.
- **historical** — prior `agent-readiness*` reports were treated as leads only.

## Report contents

- [verification.md](verification.md) — anchor/callsite evidence and method
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes and regression scenarios
- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-planning.md](stage-2-planning.md)
- [stage-3-acceptance.md](stage-3-acceptance.md)
- [stage-4-diversity.md](stage-4-diversity.md)
- [stage-5-penalties.md](stage-5-penalties.md)
- [stage-6-amendment.md](stage-6-amendment.md)
- [stage-7-profit.md](stage-7-profit.md)

## Prompt-implementation notes check

- **R-02 (resolved):** the live harvest call passes `{ fieldHistory, cropId }`
  into `harvestedYield` at `src/farmbench/engine/crop-completion-harvest.ts:901`
  — confirmed in current source; **not re-reported**.
- **R-05 (partially closed):** `zonedRotationPenaltyFactor` has a live caller in
  `src/farmbench/engine/agronomy.ts:2075`; `rotationPenaltyForZone` remains
  caller-less in `src/` (reported as R-12, Low). `plantingRotationQuality` is
  **not** advisory-only: it feeds `seedQuality` at
  `src/farmbench/tools/registry-work-order-planting.ts:1598,2173,1631,2184`.
- **R-01 (still open):** `rotationAcceptance` refuses only on `policy: 'strict'`
  and the default is advisory; additionally the strict policy key is rejected by
  the closed `plant_field` schema (finding R-01 below).

