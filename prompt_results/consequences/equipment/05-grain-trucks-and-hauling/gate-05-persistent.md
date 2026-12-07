# Gate 5 — Persistent

| Field | Value |
|---|---|
| Persisted state | truck condition/hours/odometer, lot provenance `L-<order.id>-ELEV`, trailer bed `lastProductId`/cleanout stamps, receivables |
| Boundary | year rollover; storage structure |
| Evidence class | source-verified (state) / not re-probed (rollover) |

Assessment: lot provenance is persisted in the received lot id and the trailer
bed remembers its last product until a paid cleanout, so contamination follows
the bed across hauls. Year-boundary reset was not runtime-verified.
