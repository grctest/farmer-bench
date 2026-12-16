# Stage 2 — History write and bounding (field history)

Verdict: **Fully functional** [source-verified].

- `withFieldAndZoneHistory`/`withZonedHistory` record at harvest; `mergeFieldZoneHistoriesToField` rolls zone series into the field without duplication (latest record per year wins); the fifth season drops the oldest entry.
- `withFieldAndZoneHistoryOncePerCropYear` prevents a repeat cut from adding a second row for the same crop year.
- Trace: `field-history.ts`.
