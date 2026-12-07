# Verification - pollinator friendly

## Method

Source-first audit of the current tree (`src/farmbench/engine/certifications.ts`, catalog JSON):

- Catalog row: 0 years, 6% premium, 1,000c/acre, 1 record, 15% audit, 7 crop ids.
- `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M = 15`, `certificationLowDriftTicketRecorded` (305), `certificationHabitatWorkRecorded` (331) are exported engine helpers.
- Shared records gate, audit draw, Night audit, suspend/reinstate and sale resolution.

## Not verified

- Whether the habitat/low-drift helpers are required by the records-complete check for this cert specifically (they are exported and tested by design, but the exact per-cert requirement list was not traced).
- Any runtime outcome or profitability (no probe).
