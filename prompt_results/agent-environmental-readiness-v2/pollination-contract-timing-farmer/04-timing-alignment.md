# Stage 4 - Timing alignment

## What works (source-verified)

- At settlement the apiary increments `bloomOverlapDays` for each contract day on which a contracted colony's field is flowering (`floweringFieldIds.has(fieldId)`), so overlap is measured against real stand state, not the offer's projection.
- `phenology.ts#stageForGdd` maps the stand's GDD to its stage, and the flowering stage is the gate (`if (!flowering || bloomOverlapDays <= 0) return false` at line 1689).
- The offer's stage field prefers the live flowering stage when already flowering.

## Gaps for an agent

- The agent cannot see overlap prospectively: the projected window is from offer generation only, and the stand's actual stage can drift; there is no "expected overlap days" read (Medium).
- A contract accepted after bloom ends still books the deposit and settles at the booking fee - the offer should be suppressed once the window is past (Low).

## Verdict

**Functional**: alignment is judged at settlement from real flowering.
