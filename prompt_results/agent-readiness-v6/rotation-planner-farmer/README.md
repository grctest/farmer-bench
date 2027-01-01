# Prompt: The rotation-planner farmer — agentic readiness audit

Audit prompt: `prompts/scenario-prompts/89-rotation-planner-farmer.md`.
Re-derived from the current tree on 2026-12-29 (source-first; no live model
provider). Remediation implemented and source-verified on 2026-12-31.

## Verdict

**Fully functional (technical) after remediation** — all findings R-01..R-14 are
implemented and verified through focused unit/regression tests. No
"partially functional" defect remains in the rotation-planner surface.

- **Technical support:** resolved. The strict rotation gate is reachable from
  `plant_field` (`rotationPolicy: strict` → `ROTATION_REJECTED`); crop-plan ids
  are unique across amendments; per-zone history and acceptance verdicts are
  published; zoned harvest applies the continuous-corn ceiling; rotation is
  priced once (daily `refinedRotationQualityFactor`) with no duplicate legume
  credit; repeat cuts are deduped per crop-year; the observation names crop
  tools; plan variance is field/year scoped; zone rotation alerts are emitted;
  crop-guide publishes rotation intervals/host groups; and tillage switching is
  guarded against pending till orders.
- **Economic result:** not re-established by a fixed-seed 365-day run in this
  pass (no runtime probe or model provider). Source-verified mechanics are live
  on both whole-field and zoned paths.

## Baseline recorded for this audit (not executed)

| Field | Value |
|---|---|
| Seed | `1` (declared for a future probe; not run) |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | `standard` (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 4 phases per day (the recorded four-season crop window) |

## Evidence classes used

- **source-verified** — read from current `src/` (and pure exported-function evaluation of schemas/pure helpers, with no simulation or dispatcher run), plus the focused regression tests added on 2026-12-31.
- **committed-artifact** — not relied on except as leads.
- **runtime-probed** — focused unit/dispatcher tests only; no fixed-seed 365-day probe.
- **historical** — prior `agent-readiness*` reports were treated as leads only.

## Report contents

- [verification.md](verification.md) — anchor/callsite evidence and method
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, regression scenarios and implementation status
- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-planning.md](stage-2-planning.md)
- [stage-3-acceptance.md](stage-3-acceptance.md)
- [stage-4-diversity.md](stage-4-diversity.md)
- [stage-5-penalties.md](stage-5-penalties.md)
- [stage-6-amendment.md](stage-6-amendment.md)
- [stage-7-profit.md](stage-7-profit.md)

## Prompt-implementation notes check

- **R-02 (resolved):** the live harvest call passes `{ fieldHistory, cropId }`
  into `harvestedYield` at `src/farmbench/engine/crop-completion-harvest.ts` — confirmed in current source.
- **R-05 (resolved in this pass):** `rotationAcceptance` is the acceptance/gate
  verdict; `refinedRotationQualityFactor` owns the priced rotation-quality
  penalty once. The duplicate legume credit was removed from
  `plantingRotationQuality` (retained in `refinedRotationQualityFactor`).
- **R-01 (resolved in this pass):** `plant_field` now accepts
  `rotationPolicy`/`strictPolicy`/`strict` aliases and the strict gate refuses
  continuous-corn plantings with `ROTATION_REJECTED`.

## Pre-remediation snapshot (2026-12-29 audit)

The original audit recorded the tree as **Partially functional (technical)**:
`rotationAcceptance` was advisory by default and its strict branch was
unreachable through the closed `plant_field` schema; per-zone history was
hidden; the zoned harvest skipped the continuous-corn ceiling; rotation
pressure was charged in two channels; crop-plan amendment collided on ids;
ledger variance was mis-attributed; `record_crop_plan` did not forward `amend`;
rotation intervals/diversity were not discoverable; `set_tillage_system` was
not guarded; and three zero-consumer helpers remained. Those pre-remediation
tables are preserved in [findings-and-fixes.md](findings-and-fixes.md) and the
stage documents as audit evidence, and are superseded by the Implementation
status section appended there.
