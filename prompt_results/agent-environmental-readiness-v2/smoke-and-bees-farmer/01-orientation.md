# Stage 1 - Orientation: can the agent see smoke days and forage restrictions?

Verdict: **PARTIAL**.

## What works

- The work-window readout (`manage_work_windows`, tool entry order 108 in
  `lat.md/weather.md#Work windows`) reports the cached smoke index and the
  spray/harvest/outdoor statuses with reason codes
  (`work-windows.ts#assessWorkWindow`, 200-290).
- `workWindowAlerts` publishes a smoke alert with the index and an enabling
  tool (`work-windows.ts` 390-397).
- The observation apiary block publishes `forageIndex` (which includes the
  smoke factor), `smokeTaintPct`, `varroaSeasonFactor` and mite dynamics
  (`observe-views.ts` 3789-3834).
- `get_apiary_quality` publishes `forageIndex` and `smokeTaintPct`
  (`foundation.ts` 853-869).

## What is broken for an agent

- Neither apiary read publishes the current **smoke index** or the work-window
  restriction that produced it; the agent sees the downstream forage index and
  accumulated taint but must call `manage_work_windows` separately to learn why.
- The smoke-taint apiary alert has no `enablingTool` field, unlike the water,
  mite, dearth and split alerts (`bees.ts` 908-916 vs 875-884, 899-906,
  956-965).
- `get_apiary_quality` does include `smokeTaintPct`, so the prompt's note that
  it omits it is stale for this tree.

## Fix

- Publish `smokeIndex` and `workWindowRestricted` in the apiary block and add
  `enablingTool: 'manage_bees action=clean_storage'` to the taint alert.
