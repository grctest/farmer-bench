# Gate 5 - Persistent

Prompt `08-guardian-dogs` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Surviving state**: dog health, care ages, walk stamps, yardSiting, guardianHerdIds, predation
  history, mortality debt, bite liability.
- **Carrier**: `HerdState` (`predation`, `yardSiting`, `care`, `healthPct`).
- **Year boundary**: no clearing path at day 365; a replacement dog gets a new herd id and does
  not inherit a prior dog's walk stamp (protection must be re-earned).
- **Observation/recovery**: reads and paid actions share fields.

Result: **PASS**.
