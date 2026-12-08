# Intercrop-grazing farmer audit

Audit of the companion-crop + grazed-cover + termination seam in FarmBench.

## Overall verdict

**Partially functional.**

Enhancement pass: original verdict -> enhanced verdict: **Partially functional ->
Partially functional** (unchanged). All eight findings re-verified at their current
symbols; one new Low finding was added (status omits cover-mix-only stands).
Counts: confirmed 8, corrected 0, invalidated 0, new 1. Runtime not re-probed.

- **Technical support:** the public tools `plant_intercrop`, `graze_cover_crop`, `terminate_intercrop` and `get_intercrop_status` are registered, phase-gated, and wired to real engine mutations. Companion planting, direct termination, grazing records, feed/manure credits, soil N, residue and alerts exist in source. The loop is weakened by a unit-scale mint in grazing, no cover-forage regrowth during rest, and shared-forage loss on termination.
- **Economic result:** not established and not trustworthy. Source arithmetic shows `graze_cover_crop` credits herd feed value far beyond the standing forage removed per head-day on multi-acre fields, so profitability cannot be attributed to the intended companion-herd economics.

## Evidence setup

- Seed: **42**
- Ruleset: **current ruleset** (`realism_v1` per `lat.md/livestock.md`)
- Opening scenario: **standard diversified farm**
- Horizon: **365 days**
- Runtime: **not re-probed**. No dispatcher probe was authorized; no `bun test`, check chain, model provider or lat CLI was run.

## Document index

| File | Scope |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Status reads and alert discovery |
| [stage-2-planting.md](stage-2-planting.md) | `plant_intercrop` |
| [stage-3-grazing.md](stage-3-grazing.md) | `graze_cover_crop`, rest, residual, feed/manure |
| [stage-4-termination.md](stage-4-termination.md) | `terminate_intercrop` and N/residue |
| [stage-5-herd-accounts.md](stage-5-herd-accounts.md) | Feed value, reserves, mortality and manure |
| [stage-6-cash-crop-interplay.md](stage-6-cash-crop-interplay.md) | Competition, nutrient uptake, standard cover path |
| [stage-7-profit.md](stage-7-profit.md) | Repeat cycles, year boundary, NAV and economics |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings and exact fixes |
| [verification.md](verification.md) | What was and was not verified, queries and evidence |

## Evidence labels

Every material claim is labelled **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. This audit has no runtime-probed claims.

## Current-note reconciliation

- `C-60-1` was **not reproduced**. The registry accepts a direct `terminate_intercrop` when the field has an unterminated companion (`src/farmbench/tools/registry/intercropping.ts:97-125`), and the engine terminates it without a work order (`src/farmbench/engine/intercropping.ts:432-479`). The work-order fallback is only used when the field has no companion seam.
- `L-60-1r` remains: `get_intercrop_status` returns only an alert count (`src/farmbench/tools/registry/intercropping.ts:188`).
