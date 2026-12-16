# Path 5 - Movement cap

Claim under test: `HERD_MOVEMENT_CAP` must bound repeated certificates
(`lat.md/livestock-systems.md#Movement, processing, and reportables`).

## Source evidence (source-verified)

- `HERD_MOVEMENT_CAP` = 256 (`src/farmbench/engine/livestock-movements.ts:57`).
- `appendHerdMovement` slices to the cap but preserves the earliest purchase row, so purchase proof survives trimming (`:166,179`).
- `movementPage` clamps pages to 1..200 and `get_livestock_movements` returns only the requested page plus page-local certificate ids.
- `issueMovementCertificate` blocks moves under standstill and is the paper trail for a movement; the cap is on retained rows, not on the number of moves legally possible in a year, so an agent can move more often than 256 times only if older rows roll off - the purchase row stays.
- `MOVEMENT_RECORD_CAP` in `livestock-cohorts.ts` has the same value but no callers (`lat.md/nutrient-herd-detail.md#Cohort and animal limits`).

## Observed state changes

Each movement appends a bounded row and may consume a certificate; older non-purchase rows are dropped at the cap.

## Rejection codes

Standstill/control-zone/quarantine/withdrawal/traceability refusals from the shared sale gate.

## Score effect

Indirect through sale gates and processing.

## Verdict

PASS (source-verified). The cap bounds payloads; it is not a dedupe of certificates, so a repeated certificate for genuinely new movements is legal by design.
