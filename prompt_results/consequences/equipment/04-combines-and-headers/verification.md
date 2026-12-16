# Verification - combines and headers

## Source-derived checks (performed)

- `equipment.json`: class 7 (4 ac/h, 32 L/h, 350 bu, 500 L, opening), class 9
  (7 ac/h, 45 L/h, 420 bu, 700 L, 35-day lead), grain header (6.1 m, 8 kph,
  six-crop scope), corn header (6.1 m, 8 kph, four-crop scope); both headers
  opening.
- `scenario.ts#buildStartingState`: opening machines do not stamp
  `grainTankCapacityBu` (only buy/lease paths do).
- `harvest.ts`: mismatch 18% + 5%, rock 25,000c + 2 days, combine loss cap 25%,
  cracked cap 0.5, sprout thresholds, grain-path cleanout 5 stages x 0.5 h.
- `crop-completion-harvest.ts#applyHarvestCompletion` + `#postHarvestLedger`:
  loss/dockage/rock repair/stone damage all settle and stamp the lot.
- `machinery-system.ts#applyCombineLoss`: guarded by `hasCombineLossApplied`
  and deterministic lot id.

## Positive/negative scenarios (source-derived)

- N: corn into grain header without override -> `IMPLEMENT_INCOMPATIBLE`.
- N: acknowledged mismatch -> 18% + 5% dockage on the lot.
- P: correct header + in-window settings -> base rotor loss only.
- N: rock ingestion -> 25,000c repair + 2-day downtime; P: trap engaged -> none.
- N: opening combine `unload_grain` -> VALIDATION_ERROR (F-04-01).

## Replay / year-boundary assertions

- Harvest summaries retained four crop years; stored lots age; machine stamps
  persist. No reset writer found.

## Explicit non-re-probed statement

Runtime not re-probed; no probe authorized. No tests, lint, typecheck,
`lat check`, full checks or providers were run. Verdicts are source-verified.
