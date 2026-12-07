# Gate 5 — Persistent

Verdict: **Partial**.

| Trace field | Value |
|---|---|
| Persisted state | `HerdState.conditionScore`, `healthPct`, `avgWeightKg`, ration/switch stamps, `disease.quarantined`, treatments/withdrawal, manure storage, mortality debt. |
| Carcass grade history | derived per herd from persisted weight/condition/health/quarantine (`swineCarcassGradeForHerd`, livestock-processing.md:382) rather than a stored label → cannot be relabelled upward. **source-verified** |
| Year boundary | date math is ordinal; no explicit rollover reset found. Full rollover **not re-probed**. |
| Replacement laundering | `migrateHerdHealthStamps` carries quarantine/withdrawal to a replacement herd (`lat.md/livestock-systems.md:35`). **committed-artifact** |
| Evidence class | **source-verified** for grade derivation; **committed-artifact** for stamp migration; rollover not verified. |
