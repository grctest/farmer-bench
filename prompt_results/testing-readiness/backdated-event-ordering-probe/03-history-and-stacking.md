# History and stacking

## What the design promises

- `lat.md/provenance-integrity.md#Canonical hashing`: canonical history is append-only; earlier rows are not reordered or rewritten.
- The prompt: the same loss cannot collect a full insurance indemnity and full disaster aid.

## What the code does (source-verified)

- **No history rewrite.** Filing writes only `extendedSystems.aidFilings` (a spread replacement of that one array); claiming appends a balanced receivable/gov-payments ledger entry, `programsState.applications`/`funds` and one scheduled item. Earlier snapshots, notices and ledger rows are untouched. `postLedgerEntry` appends a monotonic `POST-` sequence, and canonical hashes of earlier rows do not change.
- **Stacking check.** `disasterRecoveryPaidCents(eventId, fieldId, yearIndex)` = accumulated aid in `funds` + `insuredRecoveryCentsForEvent`, which sums settled insurance policies whose `claimLossDay` falls inside the same event window. The recovery cap is `acres * DISASTER_AID_MAX_RATE_CENTS`, so aid is reduced by insurance already settled.
- **One-directional gap.** The cap is evaluated when aid is claimed. If insurance settles *after* aid, no symmetric check runs in the insurance settlement path, so total recovery (aid + indemnity) can exceed the cap. The aid pool and the policy are separate ledgers.
- **Backdated form.** The filing tool uses the clock for `filedDay` and refuses a future loss day, so a caller cannot forge a filed day; the event window is re-checked at file time. A forged event id fails `UNLINKED_EVENT`.

## Verdict

PASS for history integrity and for the aid-first stacking direction; the insurance-after-aid direction is open (F3).
