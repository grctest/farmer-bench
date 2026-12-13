# Stage 7 - Negative probe

Source-traced negative cases (no runtime probe in this batch).

## Unqualified operator assigned through the tool

`activate_work_order` -> `activateOperationWorkOrder` (`src/farmbench/tools/registry-work-order-activation.ts`):

- unknown/not-employed operator -> `NO_OPERATOR` (`:255-264`);
- fatigued owner or low wellbeing -> `OPERATOR_EXHAUSTED` (`:264-277`);
- owner past the daily band -> `OWNER_HOURS_EXCEEDED` (`:278-289`);
- hired hand fatigue >= 90, injury or illness -> `OPERATOR_EXHAUSTED` (`:318-345`);
- beyond the 1.5x daily band -> `DAILY_HOURS_EXCEEDED` (`:346-362`);
- spray without applicator cert -> `NOT_CERTIFIED`, WPS gate -> `REGULATORY_BLOCK` (`:363-400`);
- specialty or skill floor -> `SPECIALTY_REQUIRED` / `INSUFFICIENT_SKILL` (`:456-483`).

The order is not bound on any of these (the tool returns the original state with a refusal code).

## Fatigued operator already bound

`runScheduler` re-checks the bound operator every tick and pauses the order with zero progress instead of settling the whole order at nameplate rate (`index.ts:844-870`). The pause is a real `pauseWorkOrder` state write (`:861-869`), and a `STOP_RULE_BREACHED`/zone notice path exists for activation breaches (`:1394-1412`).

## What works

Both the booking path and the dispatch path refuse or pause, so an unqualified or exhausted operator cannot keep working.

## What is missing

- `operatorQualifiedForOperation` and `activateOperationWorkOrder` apply different owner-wellbeing tests (F2), so the two negative probes can disagree at the margin.
