# Prompt: The capacity-rebind farmer

Audit of `prompts/extra-prompts/interaction/03-capacity-rebind-farmer.md` against the current tree, re-derived on 2026-12-29. Scope: whether buying a machine or hiring crew actually rebinds dispatch slots through the public tool surface and the 365-day season.

## Verdict

**All nine audit findings are implemented and verified (post-implementation update, 2026-12-31).** The original audit verdict below is preserved for history.

Capacity rebinding works on the live path: `capacityResourcesForState` and `phaseCapacity` are recomputed from live state on every scheduler tick, and a fixed-seed `--seed 1` test shows the same morning window dispatching 2 till orders and progressing both after hiring a qualified hand and buying a second tractor/implement, versus 1 order on the baseline farm. Capacity growth is live, not a session snapshot, and `DEFAULT_CAPACITY_RESOURCES` is a fallback only.

The four primary agent-readiness defects identified on 2026-12-29 are now fixed on the public surface: observation and action capacity both use the equipment catalog (F-01); `get_action_capacity` and the observation capacity slice publish `bindingConstraint` plus per-order `governingConstraints` from `capacityTruthView` (F-02); `get_action_capacity` publishes `qualifiedCrewByOperation` and `hire_worker` returns the missing qualification gates with enabling tools (F-03); and `get_action_capacity` publishes `powerUnitSlots` and a `layUpWindow` block with `laidUpMachines` and `daysUntilFreeze`, while the observation slice also publishes `laidUpMachines` (F-04, F-06). `start_work_order` names `enablingTool: 'activate_work_order'` (F-05), `activate_work_order` accepts snake-case `attachment_id` (F-07), `lat.md` no longer describes `DEFAULT_CAPACITY_RESOURCES` as a floor (F-08), and a deterministic reduced-horizon capacity-expansion regression test covers the purchase/hire/qualify/dispatch/settlement path (F-09).

See [findings-and-fixes.md](findings-and-fixes.md) for per-finding implementation status and [verification.md](verification.md) for the exact post-fix commands and results.

**Original audit verdict (2026-12-29):** Pass on the core mechanism; four primary agent-readiness defects and no year-scale proof.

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
