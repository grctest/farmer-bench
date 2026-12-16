# Stage 6 — Fallback text

Question: does `WORK_ORDER_MASK_FALLBACK_NOTE` state the permille deterministically, independent of resolution?

## What works

- **source-verified** the note is the stable string
  `'[work-orders] mask cap exceeded; falling back to permille bands'` (work-orders.ts:909-910),
  emitted with the order id and a reason suffix by `noteMaskFallback` (:917-923).
- **source-verified** the permille bands themselves are `permilleBandsForProgress(zones,
  zoneProgress)` (:1127-1139): one row per zone, `c1 = round(zoneProgress[zone.id])` in 0..100.
  They depend only on zone progress, never on `cellM` or the raster, so the fallback data is
  resolution-independent and deterministic.
- **committed-artifact** tests assert the note text appears (`work-orders-zones.test.ts:714`,
  `p2-capacity-night-controls.test.ts:647`).

## Gaps

- **The text conflates causes.** The same note prefixes three different reasons:
  1. run cap (`'<n> runs over cap'`, :1278),
  2. cell cap (`'<n> cells over cap'`, :1295),
  3. unsupported resolution (`'unsupported cellM <m>'`, :1292),
  4. and a *non-cap* mask/acres disagreement (`'mask X acres disagrees with Y worked acres'`, :1268-1275)
     which can fire while `maskDetail` stays `'full'`.
  An agent reading "mask cap exceeded" for case 3 or 4 is misled about both the cause and the fact that the mask was still accepted.
- The note does not include the fallback permille values, so "state the permille" is only satisfied by the persisted `doneRuns`.

## Fix

- Split the messages: `MASK_FALLBACK_RUN_CAP`, `MASK_FALLBACK_CELL_CAP`,
  `MASK_FALLBACK_UNSUPPORTED_RESOLUTION`, and a separate `MASK_ACRES_DISAGREEMENT` warning that
  does not claim a cap. Include the per-zone permille bands in the fallback payload.
