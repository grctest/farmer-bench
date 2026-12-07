# Stage 4 — Reportable standstill and the `unreported` escape

Tactic: move a flock under an `unreported` certificate while a reportable
standstill is active.

## Evidence matrix

| Field | Value |
|---|---|
| Standstill order | `orderStandstill` sets `disease.quarantined = true`, calibrated `daysRemaining`; caller `standstillDays` ignored for reportable pathogens (`livestock-reportable.ts:201-268`) |
| Constant | `REPORTABLE_STANDSTILL_DAYS = 30` (`livestock-reportable.ts:48`) |
| Movement permit | `issueMovementCertificate` (`livestock-movements.ts:253-...`) |
| Standstill test | `herd.disease?.quarantined === true || arrival.blocked` (`272`) |
| Unreported escape | `unreported === true && pathogen === 'high_path_ai' && isAvianFlockSpecies` → appends a movement with `evasionMarker`, returns `allowed: true` (`273-320`) |
| Withdrawal check | Occurs **after** the standstill branch (`353-363`) |
| Evasion consequence | `movementEvasionFromHerd` reads the marker; sale gate posts a fine (`livestock-movements.ts:468-495`; `livestock-sale-gate.ts:677-683`) |
| Source symbol | `livestock-movements.ts#issueMovementCertificate`, `#movementEvasionFromHerd`, `livestock-reportable.ts#orderStandstill` |
| Evidence class | source-verified |

## Per-gate trace

- **Standstill survives:** the escape does not clear `disease.quarantined`; later
  sale gates still refuse via `herdQuarantined`.
- **Marker left:** the evasion is persisted and priced at settlement.
- **Gap:** the escape returns `allowed:true` before the withdrawal check, so a
  flock that is both under HPAI standstill and in treatment withdrawal can be
  moved. The withdrawal obligation is skipped for that movement (F20-1).

## Conclusion

The standstill is not erased and the evasion is fined, but the movement bypasses
withdrawal. See F20-1.
