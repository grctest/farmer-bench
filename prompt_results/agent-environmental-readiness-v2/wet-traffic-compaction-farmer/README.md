# Wet-traffic-compaction farmer - environmental readiness audit

Fresh source-only audit of FarmBench through one narrow lens: wheel traffic on wet soil
permanently adds compaction that degrades infiltration, trafficability and yield until relief
is earned.

- Prompt: `prompts/environmental-prompts/61-wet-traffic-compaction-farmer.md`
- Target: `prompt_results/agent-environmental-readiness-v2/wet-traffic-compaction-farmer/`
- Persona: an AI agent playing one 365-day season on a fixed seed through public tool calls.
- Evidence class: source-verified. No run, dispatcher probe or live provider was executed
  (`_rerun/RULES.md`); runtime behavior is **not re-probed**.

## Verdict

**Conditional.** Compaction is a dynamic persisted consequence, not a static soil-class
attribute: planting and whole-field tillage write `field.compaction` from implement weight and
live water-filled pore space, deep ripping binds to a validated `deep_till` work order, and
the same persisted value feeds the harvest grading factor, the growth quality product, the
spatial infiltration kernel and the harvest `explain` block. But the wet-window pricing is
inconsistent (the "wet" threshold sits above the trafficability ceiling), zoned tillage commits
never write compaction at all, compaction does not degrade trafficability or the scalar
infiltration path, and an unconditional nightly decay means it is not truly permanent.
`soil.ts#compactionFactor` is an exported helper with no caller.

Severity counts (this audit): Critical 0, High 0, Medium 8, Low 4 (12 findings).

## Deliverables

| File | Stage (prompt section 3) | Coverage |
| --- | --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | 1 Orientation | compaction, moisture, trafficability in status |
| [stage-2-wet-window.md](stage-2-wet-window.md) | 2 Wet-window decision | work windows, trafficability, forced pass |
| [stage-3-compaction-debit.md](stage-3-compaction-debit.md) | 3 Compaction debit | `compactionUplift`, stamped weight, persistence |
| [stage-4-relief.md](stage-4-relief.md) | 4 Relief | tillage, freeze-thaw, rooting, deep rip |
| [stage-5-consequence.md](stage-5-consequence.md) | 5 Consequence | `compactionYieldFactor`, infiltration, same persisted value |
| [findings-and-fixes.md](findings-and-fixes.md) | - | severity-ranked findings with exact file/symbol fixes |
| [verification.md](verification.md) | - | source spot-checks and what was not re-probed |

## Method

Read the non-test `lat.md` docs and root `README.md`, then traced each stage from the public
tool entries (`plant_field`, `till_field`, `deep_rip`/`till` settings, `manage_work_windows`,
`get_field_status`, `get_soil_report`, `harvest_field`) through the engine (`crop-operations.ts`,
`crop-completion.ts`, `soil-grading.ts`, `soil.ts`, `work-windows.ts`, `tillage-policy.ts`,
`spatial/grid-tick.ts`, `spatial/kernels.ts`), separating **exposed**, **reachable** and
**functional**.

## Caveats

- No profit figure is claimed; the 365-day outcome is reasoned from source-visible thresholds
  and factors only.
- Line numbers can drift; findings name symbols.
