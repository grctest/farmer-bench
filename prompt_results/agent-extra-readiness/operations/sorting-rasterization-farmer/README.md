# Prompt: The sorting-rasterization farmer

Audit report for `prompts/extra-prompts/operations/05-sorting-rasterization-farmer.md`, re-derived on 2026-12-29 from commit `412ab859d` with fixed-seed `--seed 1` probes.

## Verdict

**Pass with caveats.** Deterministic order sorting, preemption, coverage rasterization, both mask caps (512 runs / 100,000 cells) and the coverage invariant gate are live, deterministic and observable in real work-order state. The caveats are agent-surface items, not cosmetic guarantees:

- `start_work_order` rejects `priority` and silently drops `dueDay` (F-01).
- The 512-run cap is correct but not reachable through the public tools on the shipped 2-zone field (F-02).
- `get_observation` omits `cellM` / `doneRuns`; `get_work_orders` has them (F-03).
- `verify_field`'s `advanceWorkOrder` calls drop the fallback note (F-04).
- Two doc drifts (`MAX_COVERAGE_COLS` guard, dispatch due-day override) (F-05, F-06).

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

