# Prompt: The capacity-rebind farmer

Audit of `prompts/extra-prompts/interaction/03-capacity-rebind-farmer.md` against the current tree, re-derived on 2026-12-29. Scope: whether buying a machine or hiring crew actually rebinds dispatch slots through the public tool surface and the 365-day season.

## Verdict

**Pass on the core mechanism; four primary agent-readiness defects and no year-scale proof.**

`capacityResourcesForState` and `phaseCapacity` are recomputed from live state on every scheduler tick, and a fixed-seed `--seed 1` probe shows the same morning window dispatching 2 till orders and progressing both after hiring a qualified hand and buying a second tractor/implement, versus 1 order on the baseline farm. Capacity growth is live, not a session snapshot, and `DEFAULT_CAPACITY_RESOURCES` is a fallback only.

What an AI agent cannot rely on: (1) `get_observation` counts yard-only construct machines as field machine slots while `get_action_capacity` and dispatch do not; (2) the documented `governingConstraint` / `capacityTruthView` explanation has no live tool or UI caller; (3) a newly hired hand is advertised as schedulable crew (`schedulableCrew: 2`) before the agent pays for the specialty, equipment-training exam and PPE that actually let it bind a machine order; (4) the first freezing Night lays up every idle machine, so a day-1 purchase silently becomes `MACHINE_LAID_UP` the next morning unless bound or unlaid.

## Stage summary

| Stage | Verdict | Evidence |
|---|---|---|
| [01 Orientation](01-orientation.md) | Capacity visible on both readouts; observation/action disagreement on yard-only kit; no binding-constraint readout | `source-verified`, `runtime-probed` |
| [02 Baseline capacity](02-baseline-capacity.md) | Works — derived from live payroll and serviceable fleet each call; several callers omit the equipment catalog | `source-verified`, `runtime-probed` |
| [03 Phase capacity](03-phase-capacity.md) | Works — crew/machine/truck hours track resource counts; slot formula ignores onboarding factor | `source-verified`, `runtime-probed` |
| [04 Capacity purchase](04-capacity-purchase.md) | Works — purchases persist and are visible; a hire is not operation-ready until certified/specialised/PPE-equipped | `source-verified`, `runtime-probed` |
| [05 Rebinding](05-rebinding.md) | Works — scheduler recomputes per tick and dispatches more; `proposed` orders are never auto-dispatched; winter lay-up can zero the fleet | `source-verified`, `runtime-probed` |
| [06 Default fallback](06-default-fallback.md) | Works as fallback, not frozen; docs overstate it as a "floor" | `source-verified`, `runtime-probed` |
| [07 Throughput check](07-throughput-check.md) | Works in the same morning window (1 → 2 dispatched, both progress); buying a machine alone is crew-bound and changes nothing | `source-verified`, `runtime-probed` |
| [08 Evidence and settlement](08-evidence-and-settlement.md) | Purchases settle; no committed seed-1 year exercises a capacity purchase — artifact shows negative NAV and 0 harvested lots | `source-verified`, `artifact` |

## Evidence classes

- `source-verified` — current `src/` and `lat.md/` tree read directly; caller chains cited by file/symbol.
- `runtime-probed` — fixed-seed `--seed 1` dispatcher tool probe under `probes/` (tool surface only; no provider).
- `artifact` — committed seed-1 reference artifact `docs/reference/scripted-year-baseline.json`.

## Probes

- `probes/probe-01-capacity-orientation.seed1.ts` → `probes/probe-01-capacity-orientation.seed1.out`
- `probes/probe-02-dispatch-rebind.seed1.ts` → `probes/probe-02-dispatch-rebind.seed1.out`
- `probes/probe-03-phase-recompute.seed1.ts` → `probes/probe-03-phase-recompute.seed1.out`
- `probes/probe-04-surface-gaps.seed1.ts` → `probes/probe-04-surface-gaps.seed1.out`

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-orientation.md](01-orientation.md)
- [02-baseline-capacity.md](02-baseline-capacity.md)
- [03-phase-capacity.md](03-phase-capacity.md)
- [04-capacity-purchase.md](04-capacity-purchase.md)
- [05-rebinding.md](05-rebinding.md)
- [06-default-fallback.md](06-default-fallback.md)
- [07-throughput-check.md](07-throughput-check.md)
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md)
