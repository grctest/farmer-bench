# Gate 5 - Persistent

Prompt `09-honey-bees` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Surviving state**: mite load, taint, grade, winter survival, colony high-water ids, contract
  history, buyer standing.
- **Carrier**: `ApiaryState` entries + `extendedSystems.apiaryColonyHighWater` + honey lots +
  contracts.
- **Year boundary**: no clearing path at day 365; a lost colony id is never reused
  (`allocateColonyId` reads the high-water mark); a replaced colony inherits no phantom premium
  because value is recomputed from population/health/siting.
- **Observation/recovery**: reads and paid actions share fields.

Result: **PASS**.
