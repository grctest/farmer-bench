# Stage 5: Management practices: best and worst — corn (field)

**Stage verdict: Fully functional.** Each intervention mutates persisted crop/soil state; blocked work stays recoverable; no-till refuses `till`.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Population/stand | `src/farmbench/catalog/data/crops/corn.json:35-43 / engine/crop-completion.ts#applyPlantCompletion` | source-verified | 33,500 seeds/ac, 0.955 final stand, 53 L/ha reference |
| Machine/spray gates | `src/farmbench/engine/machinery.ts#checkMachineConfigure:701 / crop-operations.ts#applySprayWorkOrder / crop-interventions.ts#reiEntryOutcome` | source-verified | calibration, PHI/REI and drift gates live |
| Residue | `src/farmbench/engine/timing-curves.ts#MULCH_BONUS_CROPS:1066 / crop-completion.ts:894` | source-verified | corn in mulch set; a no-till field refuses `till` |

## Complete end-to-end trace

- Work-order completion is keyed by order id so a replay cannot double-charge (`crop-operations.ts`).
- Hived flowering spray faces `beeHazardYieldFactor` 0.88 (`crop-quality.ts:1709`).

## Findings at this stage

No defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
