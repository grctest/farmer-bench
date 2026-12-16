# Stage 2 — Zone commit and rollback (field zones)

Verdict: **Fully functional** [source-verified].

- `buildFieldZonesFromSamples`/`buildFieldZonesFromPlan` produce a bounded zone array with `zoneSoils` and `zoneHistories`; `applyZoneDECommit`/`isZoneDEOp` persist per-zone planting.
- Invalid counts, out-of-range potential and acre mismatch are refused by `assertFieldZones` before state is replaced, so a failed commit leaves the field unchanged.
- Trace: `field-zones.ts`, `crop-zone-commit.ts`.
