# Prompt: The sorting-rasterization farmer

Audit report for `prompts/extra-prompts/operations/05-sorting-rasterization-farmer.md`, re-derived on 2026-12-29 from commit `412ab859d` with fixed-seed `--seed 1` probes.

## Verdict

**Pass — all previously flagged caveats are implemented and verified.** Deterministic order sorting, preemption, coverage rasterization, both mask caps (512 runs / 100,000 cells) and the coverage invariant gate are live, deterministic and observable in real work-order state. The six agent-surface and doc-drift caveats from the original audit are now closed:

- `start_work_order` accepts and persists `priority` and `dueDay` (F-01).
- The 512-run cap is reachable through the public tool surface via `coveragePolygon` (F-02).
- `get_observation` publishes `cellM` alongside `coverageRuns` / `coverageInvariants` (F-03).
- `verify_field`'s advance path receives the fallback-note sink (F-04).
- `MAX_COVERAGE_COLS` documentation matches the code (F-05).
- `lat.md` documents the live dispatch fairness selector within the top class (F-06).
- The cell-cap notice count matches the allocated grid (F-07).

See [findings-and-fixes.md](findings-and-fixes.md#implementation-status) for the per-finding implementation evidence.

## Evidence summary

| Check | Result |
|---|---|
| Source symbol anchors | 10 checked, 0 missing, 0 zero-caller |
| lat.md references | 8 checked, 0 unresolved |
| Runtime probes | 2 fixed-seed scripts, outputs committed in `probes/` |
| Unit tests | 50 pass / 0 fail across 4 engine test files |
| 365-day live dispatcher year | not run (documented limitation) |

## Report contents

- [verification.md](verification.md) — evidence classes, anchors, caller chains, probe commands, year-scale limitation
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes
- [01-orientation.md](01-orientation.md) — what the agent sees before a scheduling pass
- [02-sort.md](02-sort.md) — `sortWorkOrders` determinism, tie-breaks and enterprise interleaving
- [03-preemption.md](03-preemption.md) — `preemptForHigherPriority` and the live preemption path
- [04-rasterization.md](04-rasterization.md) — `rasterizeOrderCoverage` at `cellM` 1/5/10
- [05-run-cap.md](05-run-cap.md) — `WORK_ORDER_MASK_RUN_CAP` (512) fallback and `onNote`
- [06-cell-cap.md](06-cell-cap.md) — `WORK_ORDER_MASK_CELL_CAP` (100,000) boundary and note
- [07-invariants.md](07-invariants.md) — `assertCoverageInvariants` acceptance/rejection matrix
- [08-evidence-settlement.md](08-evidence-settlement.md) — are the guarantees cosmetic?
- `probes/probe-sorting-rasterization.seed1.ts` + `.out` — export-level probe
- `probes/probe-dispatcher.seed1.ts` + `.out` — public-tool and live-dispatch probe

## Scope

The lens is deterministic sorting, preemption and the two coverage-mask caps. Household/home-life, succession, nutrient/market tech trees and general profitability are out of scope except where they affect a mask or a dispatch decision.

