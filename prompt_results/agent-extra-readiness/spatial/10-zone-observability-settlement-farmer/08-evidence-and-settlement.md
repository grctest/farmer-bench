# Stage 8 — Evidence and settlement

The lifecycle and settlement core is live and observable in tool results; durability of notices and per-zone state is the remaining gap. `[SOURCE][RUNTIME]`

## Observable

- Fanout planners with per-zone gate codes, plant/advance/harvest single-zone mutations (stages 2–6).
- Idempotent `applyZoneCompletion` on the shipped scheduler path (stage 7).
- `bun test tests/unit/engine/crop-zones.test.ts` → 12 pass / 0 fail. `[RUNTIME]`

## Not durable / not probed

- Skipped-zone notice exists only in tool-result data (F1).
- `FieldObservation` has no zone slice (F3).
- Duplicate caller ids are not deduped by planners (F4).
- No full-season harvest lot / exactly-once assertion (F5).

## Fix order

F1 (persist notice) → F2 (self-stamping helper) → F3 (zone slice) → F4 (dedup) → F5 (season regression test). See [findings-and-fixes.md](findings-and-fixes.md).
