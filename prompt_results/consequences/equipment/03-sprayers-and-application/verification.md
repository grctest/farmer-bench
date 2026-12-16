# Verification - sprayers and application

## Source-derived checks (performed)

- `equipment.json`: `sprayer_self_propelled` (36.6 m, 14 ac/h, 12 L/h, 400 L,
  35-day lead, cargo `spray`+`transport_machine`) and `sprayer_pull_60ft`
  (18.3 m, 7 ac/h, 75 hp, 7-day lead) exist; only the pull-type is opening.
- `sprayer-hygiene.ts`: product mode table, changeover refusal, contamination
  cap 0.2, cleanout 4,000c, rinsate 1,500c/25,000c, storage half-life 180,
  pollinator 30-day validity, per-machine contamination isolation,
  deterministic rinsate ids, residue refusal threshold 0.1.
- `application-constraints.ts`: label table, stage ladder, drift minimum wind,
  REI ticks, resistance trips, tank-mix conflict.
- `crop-operations.ts#applySprayWorkOrder` + `registry-work-orders.ts#createSprayWorkOrder`
  enforce changeover and settle the pass.
- `machinery-system.ts#applyCalibrationConsequences` posts sprayer
  over-application waste once per order/day.

## Positive/negative scenarios (source-derived)

- N: unclean changeover without override -> `UNCLEANED_CHANGEOVER`.
- N: residue above 0.1 -> `RESIDUE_REFUSAL` at every outlet.
- P: cleanout clears only the named machine.
- N: illegal rinsate on a detected draw -> fine posts.
- P: legal rinsate -> residue cleared for that machine.

## Replay / year-boundary assertions

- Residue, contamination and resistance persist across day 365; the same-mode
  streak resets (by design).
- F-03-01: stored product expiry does not roll into the next year.

## Explicit non-re-probed statement

Runtime was not re-probed; no probe was authorized. No tests, lint, typecheck,
`lat check`, full checks or providers were run. All verdicts are
source-verified; dispatcher-path success is not claimed.
