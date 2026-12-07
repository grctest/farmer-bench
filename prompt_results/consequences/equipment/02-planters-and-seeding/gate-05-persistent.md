# Gate 5 — Persistent

| Field | Value |
|---|---|
| Persisted state | `calibrationDays.planter`, stand/cropStand, seed lot quantity, machine condition/hours |
| Boundary | `dayOrdinal` ordinals; crop-year rollover |
| Evidence class | source-verified (ordinals) / not re-probed (year rollover) |

Assessment: calibration ordinals persist on the machine and are compared by
absolute day ordinal, so they survive year rollover. Stand failure persists on
the field. A silent reset at day 365 was not found but was not runtime-verified.

Gap: contamination persistence is not implemented (see FB-EQ02-01).
