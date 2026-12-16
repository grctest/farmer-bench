# Gate 5 - Persistent

Prompt `03-dairy-cow-and-milk` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Surviving state**: SCC, mastitis cases, treatment/withdrawal, HPAI hold ticks, tank/dump
  stamps, lactation day, dry-off/rebreeding clocks, dumped-lot history, cull records.
- **Carrier**: `HerdState` fields (`scc`, `mastitis`, `lactationDay`, `treatments`, `milkHoldTicks`,
  `tankTempC`) and milk inventory lots.
- **Year boundary**: no code path clears these at day 365; a new lactation resets `scc` to 80 and
  `mastitis` to 0 at calving (a biological reset, not a boundary reset), but active withdrawal or
  hold stamps are not erased by calving.
- **Movement**: `migrateHerdHealthStamps` preserves withdrawal/quarantine on herd replacement.
- **Observation/recovery**: status reads and paid actions use the same fields.

Result: **PASS**.
