# Gate 5 - Persistent

Prompt `04-layer-hens-and-eggs` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Surviving state**: health, shell quality, litter, uncollected units, collection stamps,
  disease/quarantine, molt/light state, depopulation history, egg-lot grade/contamination.
- **Carrier**: `HerdState` + `PoultryBatchState` + inventory lots.
- **Year boundary**: no day-365 clearing path; a new lay year does not convert a refused or
  contaminated lot into premium output (the contamination stamp travels with the lot).
- **Movement**: standstill/control-zone stamps persist.
- **Observation/recovery**: reads and paid actions share the same fields.

Result: **PASS**.
