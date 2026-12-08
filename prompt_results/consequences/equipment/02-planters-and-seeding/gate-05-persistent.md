# Gate 5 — Persistent

| Field | Value |
|---|---|
| Persisted state | `calibrationDays.planter`, stand/cropStand, seed lot quantity, machine condition/hours |
| Boundary | `dayOrdinal` ordinals; crop-year rollover |
| Evidence class | source-verified (ordinals) / not re-probed (year rollover) |

Assessment: calibration ordinals persist on the machine and are compared by
absolute day ordinal, so they survive year rollover. Stand failure persists on
the field. A silent reset at day 365 was not found but was not runtime-verified.

Gap: the contamination stamp persists by type (`SeedLotState.contamination`,
`foundation-seams.ts:185-209`) and is read at establishment
(`crop-completion.ts:256`), but no game path writes it (NEW-01), so persistence
cannot be observed end-to-end.
