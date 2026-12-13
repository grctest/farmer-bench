# Stage 5 - Rejection taxonomy

Source-only: no probe. Claims **source-verified**.

| Reason | Pure checker | Public booking | Priced/booked path |
| --- | --- | --- | --- |
| PHI | refuses | **blocks** (legal mirror) | Harvest inside PHI: sample grade + violation (`crop-completion-harvest.ts:663`) |
| REI | refuses | **blocks** at activation (`SAFETY_BLOCK`) unless supervisor override (illness + violation) | Override records `REI_OVERRIDE_ILLNESS`, fatigue +15, morale -10, 2-day injury |
| PLANT_BACK | refuses | **blocks** |
| BUFFER | refuses | **blocks** (unless caller `bufferM` disables it - LA-1) |
| CROP_UNLABELED | refuses | **blocks** |
| WIND_SPEED / DRIFT_OFF_TARGET / INVERSION / RAINFAST / STAGE_CUTOFF / POLLINATOR / MAX_RATE / ANNUAL_RATE / RUP_UNCERTIFIED | refuses | **blocks under the strict default** (LA-2); with policy `standard` would be priced |
| TEMPERATURE | refuses | priced (no mapped violation kind) |
| STAGE_WINDOW | refuses | priced only if mapped (no kind) |
| Under-rate (<85% max) | not a label reason | priced: `under_rate` warning + `spray_label` violation |

Notes: the pure checker's first refusal is not the tool's behaviour - the tool re-scans with the full list and the blocking set. The prompt's "exactly PHI, REI, PLANT_BACK, BUFFER" is true only of `BLOCKING_LABEL_REASONS`; the effective gate adds the strict set because of LA-2.

Evidence matrix: Exposed pass, Reachable pass, Executed pass, Effective partial, Observable pass (warnings), Settled n/a, Repeatable pass.

Stage verdict: **partially functional** - every reason resolves to a defined path, but the effective policy differs from the published one.
