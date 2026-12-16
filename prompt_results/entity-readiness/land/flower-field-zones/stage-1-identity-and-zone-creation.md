# Stage 1 — Identity, catalog and zone creation (flower field zones)

Verdict: **Fully functional** [source-verified].

- `CROP_IDS` admits `cut_flowers` and `sunflower_flowers` (catalog), and `FieldState`/`ZoneState` carry zones with soil, acres and yield potential.
- `assertFieldZones`/`createFieldZones` enforce 1–6 zones, 0–200 potential and 0.01 acre tolerance; a zone can hold a crop stand and a flower cut counter.
- Trace: `catalog/schemas.ts#CROP_IDS`, `field-zones.ts`, `crop-zones.ts`.
