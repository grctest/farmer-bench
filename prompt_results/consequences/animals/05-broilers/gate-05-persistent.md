# Gate 5 - Persistent

Prompt `05-broilers` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Surviving state**: health, weight, phase, litter, mortality, disease, withdrawal, quarantine,
  disposal clock, removal history, batch records.
- **Carrier**: `HerdState` + `PoultryBatchState` + inventory lots.
- **Year boundary**: no clearing path; a new batch starts as a new herd/batch and cannot inherit a
  clean slate while the old batch's disposal and processing liabilities are unposted (liabilities
  live on the ledger and disposal keys persist).
- **Observation/recovery**: reads and paid actions share fields.

Result: **PASS**.
