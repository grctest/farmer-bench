# Gate 5 - Persistent

Prompt `06-sheep` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Surviving state**: health, care ages, copper stamps/withdrawal, quarantine, parasite score,
  shear year, wool lot grade, mortality debt, predation history.
- **Carrier**: `HerdState`, paddock state, inventory wool lots.
- **Year boundary**: no clearing path at day 365; an unshorn year persists as
  `woolLastShearYearIndex` and the next clip is graded from current fleece condition.
- **Replacement laundering**: a culled/replaced ewe cannot clear the prior flock's disease or
  copper record because herd-level stamps and the sale gate persist; `migrateHerdHealthStamps`
  carries quarantine/withdrawal to a replacement herd.
- **Observation/recovery**: reads and paid actions share fields.

Result: **PASS**.
