# Verification - planters and seeding

## Source-derived checks (performed)

- `equipment.json`: `planter_8row` (75 hp, 6.1 m, 5 ac/h), `planter_16row`
  (150 hp, 12.2 m, 9 ac/h, 21-day lead), `potato_planter_4row` (150 hp, 3 m,
  3 ac/h, scope `potato`, 28-day lead) exist; only the 8-row is opening.
- `crop-completion.ts`: overdue planter thins population by `1 - seedErrorPct`
  and lowers seed quality by the squared-error emergence penalty; seed-lot
  contamination is consumed by `seedLotExitGate`.
- `calibration.ts#CALIBRATION_KINDS` includes `planter`; interval 365 days;
  1 worker hour.
- `machinery-system.ts`: `PLANTER_UNCALIBRATED` notice from the Night/phase pass.
- `timing-curves.ts`: planting windows, soil-temp gate, crusting, replant and
  final-planting void factor are live.

## Positive/negative scenarios (source-derived expectations)

- N: plant 16-row with 75 hp tractor -> `IMPLEMENT_INCOMPATIBLE`.
- N: plant with overdue planter -> stand thinned by 12%.
- N: plant after final date -> void factor applied.
- P: calibrate first -> no thinning; P: replant in-season -> stand reopened.

## Replay / year-boundary assertions

- No day-365 reset of planter condition, hours, calibration ordinals or stand
  failure history; field history bounded to four seasons.
- F-02-01 is the one completion-vs-pass inconsistency found.

## Explicit non-re-probed statement

Runtime was not re-probed; no probe was authorized. No tests, lint, typecheck,
`lat check`, full checks or providers were run. Verdicts are source-verified only.
