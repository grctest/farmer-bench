# Stage 4 - Lightning gating

## What works (source-verified)

- `LIGHTNING_BASE_PROBABILITY = 0.06`, doubled on summer days 120-260 and cut
  to 0.4x otherwise, drawn with `bernoulli` on `weather.ops`
  (`work-windows.ts:16`, `:106-113`). A lightning day closes all three windows
  (`LIGHTNING_WINDOW`) and sets `restartDelayHours: 2`.
- Harvest is assessed separately from spray and both respect lightning
  (`work-windows.ts:221-277`); `harvest_field` refuses a closed harvest window
  (`field-work.ts:683-691`).
- `workWindowOperationForOrder` maps spray/harvest orders to their verdicts and
  everything else to outdoor (`work-windows.ts:331-338`).
- The restart delay is now consumed on the resume path: `autoResumeDecision`
  computes `resumeAfterTick` (`carry-over.ts:665-690`) and the scheduler resume
  loops hold the order until it passes (`scheduler/index.ts:1827-1830`,
  `:1929-1932`). This partially closes old L4.

## Gaps for an agent

- **Lightning is a day-long boolean with no storm model** (old M3, Medium): a
  single strike closes the whole day for every field, with no per-phase or
  per-hour intensity, distance or link to precipitation/convective cells.
- **No priced safety consequence** (M4, Medium): `safety.ts` has no lightning
  link; working a lightning day costs only a refused call, and the gate can be
  bypassed (H1).
- The restart delay rounds 2 h up to a 6 h phase, is not applied by the manual
  resume/activation tools, and is rarely binding because the window stays
  closed for the rest of the day (P1, Partially resolved).
- Active and queued harvest/spray/outdoor orders keep running through a
  lightning day (H1, High).

## Verdict

**Functional as a gate, not as a hazard.** Lightning closes the window and the
agent is told why, but nothing is priced and the closure is bypassable outside
the creation/resume paths.
