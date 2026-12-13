# Stage 1 - Orientation

Does the batch readout expose readiness, night temperature and the planting window before
hand-off?

**Verdict: PARTIAL.** Readiness, window and health are exposed; night temperature and the
projected chill factor are not.

## What is exposed

- The farm observation carries a `transplants` block built in
  `src/farmbench/engine/observe-views.ts` (`transplantView`, around line 5096):
  `batchCount`, `readyBatches`, and per batch `batchId`, `cropId`, `nurseryFieldId`,
  `cells`, `healthPct`, `readyYearIndex`/`readyDay`, `readyThroughYearIndex`/`readyThroughDay`.
  Alerts from `src/farmbench/engine/transplants.ts#transplantAlerts` include the deadline
  day, freshness and an enabling tool.
- `manage_greenhouse` status repeats the same batch rows and alerts
  (`src/farmbench/tools/registry/greenhouse.ts`, lines 255-269).
- `raise_transplants` returns the batch id, cost, health and ready date
  (`src/farmbench/tools/registry/crop-animal-expansion.ts`, lines 845-877).
- Field status publishes the persisted establishment credit split in
  `src/farmbench/engine/observe-views.ts#populationBonusSplitReadout` (line 652):
  `population`, `target`, `establishmentBonusPct` and a basis string.

## What is missing

- No readout of the hand-off night minimum (`tMinC`) or the destination field's frost
  adjustment, even though the planting tool computes it
  (`src/farmbench/tools/registry-work-order-planting.ts`, lines 112-151).
- No projected `transplantWeatherFactor`. The factor is only computed inside
  `src/farmbench/engine/transplants.ts#useTransplantBatch` (line 390), i.e. after the batch
  is consumed. The tool returns `establishmentFactorPct` and `establishmentBonusPct` only
  in the success payload (lines 1016-1031).
- No batch cost/value in the readout, so an expired batch is an invisible loss.

## Consequence for an agent

An agent can see *when* a batch is ready and *how long* the window stays open, but cannot
see *how cold* the hand-off night will be, so it cannot decide to wait for a warmer night
inside the window. This is finding TCE-02.

## References

- Design intent: `lat.md/crops.md#Tillage strategy and field plans` (nurseries and
  greenhouses raise bounded, dated batches), `lat.md/weather.md#Daily weather`.
- Source: `src/farmbench/engine/transplants.ts#transplantAlerts`,
  `src/farmbench/engine/observe-views.ts` (transplant view),
  `src/farmbench/tools/registry/greenhouse.ts` (greenhouse status).
