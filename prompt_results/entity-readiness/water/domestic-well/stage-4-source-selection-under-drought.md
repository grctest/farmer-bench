# Stage 4 — Source selection under drought (domestic well)

Verdict: **Partially functional** [source-verified].

- `selectWaterSource` filters on limit ≥ required and availability > 0 and sorts by cost, reliability desc, id; `waterSourceDroughtAvailability` applies the well cut `1 − 0.25·severity`, reclaimed `1 − 0.1·severity`, surface cutoff `0.35 + (1 − reliability)·0.5`.
- **Gap WATER-A (High, prompt DW-01/RS-02)**: `ensureFieldWater` lazily creates `defaultRight` (25 ML, sourceType `well`) and `defaultWell` (3,000 LPM, 100 condition) whenever the parcel supports irrigation. That free well has 20× the domestic well's flow and better condition/reliability, so buying `domestic_well` is dominated and the priced source is bypassed.
- Fix: require a purchased right for irrigation (or make the default well small/unpriced and expiring), and add a regression that a fresh irrigable field has no free 3,000 LPM capacity.
- Positive regression: without a purchase, `irrigate_field` returns `NO_WATER_RIGHT`. Negative regression: an existing purchased right keeps its catalog flow.
- Trace: `water-rights.ts#ensureFieldWater` (191-227), `#defaultRight`, `#defaultWell` (153-177).
