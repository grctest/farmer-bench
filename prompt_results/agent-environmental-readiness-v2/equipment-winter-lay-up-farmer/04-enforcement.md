# Stage 4 — Enforcement

Question: does lay-up actually protect machines through winter, or is it notice-only?

## What works

- **source-verified** `layUpProtectionActive` returns true for a laid-up machine in the lay-up year (or through a recorded `layUpThroughYearIndex`), and the cold-soak loss path skips protected machines. So lay-up is not a notice: it changes the condition-loss outcome.
- **source-verified** the `MACHINE_LAID_UP` notice is emitted beside the state change, not instead of it.

## Gaps

- Protection is year-scoped; there is no automatic spring release tool notice, and a machine can stay `laidUp` into the next year with `layUpThroughYearIndex` undefined (protection lapses but `laidUp` remains true, so it still occupies shed space and reads as stored).
- No enforcement that a machine must be laid up before a freeze: the automatic pass does it for you, and a machine kept busy through winter simply takes exposure.

## Fix

- Clear or re-stamp `laidUp` at the spring boundary in the Night pass (or set
  `layUpThroughYearIndex` explicitly on lay-up), and publish a `LAY_UP_EXPIRED` notice.
