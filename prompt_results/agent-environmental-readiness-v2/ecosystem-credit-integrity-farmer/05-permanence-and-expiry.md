# Stage 5 — Permanence and expiry

Question: do credits actually get clawed back and expired, with live callers?

## What works

- **source-verified** `expireEcosystemRecordsForState` is called from the compliance Night sweep
  (`src/farmbench/engine/compliance.ts:321`), so term-end expiry is a live Night path;
  `expireEcosystemRecords` retires enrolled/pending records and verified records whose term
  ended (`ecosystemRecordExpired`).
- **source-verified** `ecosystemPermanenceClawback` prices 2× the paid amount on a permanence
  breach (`yearsHeld < permanenceYears`) or the declared percentage on a reversal, and
  `cancelEcosystemEnrollmentRecord` applies it on the cancellation path.
- **source-verified** `ecosystemNavCents` excludes settled records and subtracts the registry
  fee, so an expired/paid record cannot keep NAV value.

## Gaps

- **source-verified** `ecosystemPermanenceClawback` has no Night caller: its callers are the
  cancellation helper in the same module and `ecosystemPendingClawbackCents`, a read-only
  projection. A practice breach without an agent cancellation claws nothing back. The prompt's
  "[Medium] settlement still keys on a free-text note marker" matches: the once-guard is a
  note marker rather than a typed ledger key.
- Expiry marks the record but does not post a cash/credit adjustment; the already-verified NAV
  is simply dropped, so the credit's disappearance is silent in the ledger.

## Fix

- Add a Night permanence audit: re-check verified records against persisted practice evidence
  and call `cancelEcosystemEnrollmentRecord` on breach; post the clawback through a typed
  ledger once key and emit a notice.
