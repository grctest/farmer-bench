# Herbicide carryover - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/weed-02-herbicide-carryover.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** The plant-back gate and spray booking exist in the engine and forms, but there is no residue meter, crop-safety table, earliest-safe-date countdown or traceable spray history in the dashboard.

## What the prompt asks for

- Show herbicide residue as a field meter that decays over time, faster with more organic matter.
- Make the plant-back restriction concrete: allowed crops, days remaining and why.
- Refuse a risky planting with a specific reason and a useful alternative, without destroying anything.
- Keep the spray that caused the residue traceable: product, date, field and cost in one history list.
- Provide a Residue chip after a spray, a Soil card, a planting warning and spray history.
- Teach patience and rotation as tools.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Residue chip on the field after a spray | no | no | no | Field tiles keep crop/stage/acres only (`src/_astro/src/game/view-model.ts:72-88`); no residue projection exists |
| Residue meter and band | no | no | no | Plant-back stamps live on field state (`src/farmbench/engine/state/field-state.ts:107-108`); no view renders them |
| Days to safe planting / earliest date | no | partial | no | `labelGateInputs` publishes `plantBackElapsedDays` and `plantBackRequiredDays` (`src/farmbench/engine/observe.ts:394-402`), but no component reads them |
| Crop-safety table | no | no | no | Crop tolerance is catalog state; not projected |
| Planting dialog shows the check before confirm | no | partial | no | `Plant a crop` is a Guided chore (`src/_astro/src/game/action-catalog.ts:44-52`); the gate runs in the engine and returns a refusal after submit (`src/farmbench/engine/application-constraints.ts:612-615`) |
| Refusal with required days and an alternative | partial | partial | no | Refusal is a tool-envelope line in the journal (`language.ts:132-153`); no alternative crop list |
| Spray history traceable to the residue | no | partial | no | Spray work orders are in `context.workOrders` (`PlayScreen.tsx:559-563`); Records is a flat id list (`records-dialog.tsx:76-105`) |
| Decay countdown each day | no | no | no | State decays but nothing shows it |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **Residue is invisible until it blocks.** The planting gate is real (`application-constraints.ts:612-615`), but the player learns about it only from a failed tool call.
- **The existing gate data is unused.** `plantBackElapsedDays` and `plantBackRequiredDays` are published in `labelGateInputs` (`observe.ts:394-402`) and could drive a chip and dialog row today.
- **No end date.** Even the refusal shows days, not `safe on day 157`; the prompt explicitly asks for an end date.
- **No crop table.** There is no list of `safe today`, `safe in N days` or `not recommended` crops with reasons.
- **No residue history.** The spray order that created the stamp is not linked to the field's residue in any UI.
- **Organic matter is not part of the story.** The field observation has soil texture and organic matter-driven functions, but no "your soil clears this slowly" line.
- **No scouting for visible injury.** A carryover injury read is not surfaced.

## Proposed UX

- **Residue chip** on the field tile after a herbicide pass: `Residue: Caution` with a small meter. Hovering/focusing reads `Plant-back: 28 days required, 9 left`.
- **Soil card** in the field drawer:
  - Meter with a band (`clear`, `low`, `caution`, `restricted`).
  - `Organic matter 3.2% - this soil clears residue at a moderate rate`.
  - `Earliest safe planting: day 157 (in 9 days)`.
  - The last spray: product, date, acres and cost.
- **Crop table:** rows for the crops in the catalog with `Safe today`, `Safe in N days` or `Not recommended`, plus a one-line reason.
- **Planting dialog row:** after the crop is chosen, a row turns green `Plant-back met` or red `Plant-back not met - 28 days required, 9 remaining`. The red row expands to `Plant a tolerant crop` (with the safe list) and `Wait until day 157`.
- **Spray history:** `Day · product · field · acres · cost · created residue`, linked from the Soil card.
- **Empty state:** `No herbicide residue recorded on this field.`
- **Primary flow:** (1) a spray completes and the chip appears; (2) the player plans a planting and sees the red row before confirming; (3) they choose a tolerant crop or wait; (4) the chip clears on the safe day; (5) the history shows which spray caused it.

## Data and server needs

- Project residue and plant-back into `TurnContext.fields`: `plantBackUntilDay`, `plantBackUntilYear`, `plantBackRequiredDays`, `plantBackElapsedDays`, `earliestSafeDay`, `residueProductId`, `residueSprayDay`, `organicMatterPct` and a band.
- Expose the crop tolerance list for the current product with per-crop status and reason (catalog-driven).
- Include the originating spray order in the residue record, with cost and acres.
- Return a typed refusal from `plant_field` (`cropId`, `daysRequired`, `daysRemaining`, `safeDay`, `safeCropIds`) so the dialog can render the row and alternatives.
- Post a receipt confirming a legal planting with the residue value at planting.

## Accessibility

- Keyboard path through the Soil card, the crop table and the planting dialog.
- Bands use words and icons; the meter is also numeric.
- The crop table is a real table with headers and row descriptions.
- Units: days, `%`, `¢`; figures are tabular.
- Reduced motion: the countdown updates without animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can see residue and the earliest safe planting date without reading JSON or a tool name.
- [ ] The planting dialog shows the plant-back check and the crop's status before confirming.
- [ ] A restricted planting is refused with the required days and an alternative.
- [ ] A safe planting succeeds and is receipted.
- [ ] Residue decays visibly over days and clears the chip.
- [ ] The spray that caused the residue is traceable in history.
- [ ] The refusal appears in the journal and changes nothing.

## Core dependencies (out of scope)

- Residue decay rates, plant-back days per unit and crop tolerance lists are engine and catalog rules.
- Organic-matter effects on decay are engine calibration.
- Injury to a planted crop from carryover is engine yield modelling.
