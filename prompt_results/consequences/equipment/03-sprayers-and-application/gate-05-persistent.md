# Gate 5 — Persistent

| Field | Value |
|---|---|
| Persisted state | hygiene residue/contamination maps, `calibrationDays`, machine fuel grade/contamination, crop lots |
| Boundary | day ordinals; year rollover; per-machine/per-field maps |
| Evidence class | source-verified (state shape) / not re-probed (rollover) |

Assessment: residue and contamination are persisted maps, not transient labels,
and are keyed by machine and field. Calibration uses absolute day ordinals. A
year-boundary reset was not observed in the read path but was not runtime-verified.
