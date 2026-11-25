# Stage 2 — PHI breach

Harvesting inside a spray's pre-harvest interval is enforced, not merely recorded: the whole-field harvest completion flags `phiViolated`, relabels the lot `sample` and records a label violation for the inspection lottery. The zoned path blocks harvest before this point and documents `phiViolated = false` by construction.

## What works

- Detection: `src/farmbench/engine/crop-completion.ts:879-897` scans completed spray work orders on the field, computes `daysSince` from `lastProgressTick` and sets `phiViolated = true` when `0 <= daysSince < label.phiDays`. [[lat.md/compliance-trade#Application label checks]]
- Effect on the lot: `grade: phiViolated ? 'sample' : (...)` at `:1115`, and `phiViolated: true` on the harvest report at `:1148`.
- Downstream gate: `if (!phiViolated)` at `:1303` controls the inspection/violation branch, so the breach is priced at harvest, not only displayed. [[lat.md/crops#Yield and harvest]]
- The zoned path (`src/farmbench/engine/crop-zones.ts:863-864`) hard-codes `phiViolated = false` with the comment "blocked above; harvest here is post-PHI by construction" — a deliberate division of labour, not a divergent second implementation.

## What is broken or missing for an AI agent

- The `sample` label from PHI enters the same grade bucket as mold downgrades, so an agent cannot tell from `grade` alone whether the penalty was residue-driven; `phiViolated` is a separate flag and `sampleGradeSuspected` a separate risk flag, but no single `downgradeReason` field exists.
- The inspection lottery at `crop-completion.ts:1303` is seed-driven; an agent cannot preview whether a PHI breach will actually draw a fine, only that the lot is downgraded.

## How to fix

- Add a `lotDowngradeReason` seam with values `phi` / `mycotoxin` / `cracked` / `disease`, and expose the resolved reason in `saleableLots`.
- Document in [[lat.md/compliance-trade#Food safety]] that the zoned path prevents PHI breaches before harvest while the whole-field path prices them via `sample` grade.

## Evidence

Source-verified: `crop-completion.ts:879-897,1115,1148,1303`; `crop-zones.ts:863-864`; `observe-views.ts:366`. Runtime probe unavailable (EIO), see folder README.
