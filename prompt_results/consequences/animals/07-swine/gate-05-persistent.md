# Gate 5 - Persistent

Prompt `07-swine` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Surviving state**: health, care ages, ration stamps, disease, quarantine, withdrawal, manure
  debt, mortality debt, carcass grade history.
- **Carrier**: `HerdState`, manure storage state, inventory lots.
- **Year boundary**: no clearing path at day 365; replacement gilts or a split lot cannot launder
  the prior herd's disease/withdrawal because stamps live on herd state and `migrateHerdHealthStamps`
  carries quarantine/withdrawal to a replacement.
- **Observation/recovery**: reads and paid actions share fields.

Result: **PASS**.
