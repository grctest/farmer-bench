# Stage 11 — History durability and invariants (field history)

Verdict: **Partially functional** [source-verified].

- `withFieldAndZoneHistory` records one row per harvest via the once-per-crop-year guard; `mergeFieldZoneHistoriesToField` keeps zone and field consistent at write time.
- Zone-series invariants check order, dedup and the four-season cap at `state/invariants-extra.ts:2169`.
- **Gap FH-B (Low)**: no invariant asserts the merged field series equals the zone series, so a stale merge can survive a tick.
- Trace: `invariants-extra.ts:2169`, `field-history.ts#mergeFieldZoneHistoriesToField`.
