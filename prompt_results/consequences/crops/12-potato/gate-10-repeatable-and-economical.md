# Gate 10 — Repeatable and economical (potato)

Verdict: **partial**.

## Trace tuple

- Public action: run a second potato season with the mandatory plow.
- Handler: rotation pressure (`crop-quality.ts#rotationPathogenPressure`, 3-year interval),
  plow flag and till, planting, harvest.
- Engine mutation: 3-year rotation penalty on a repeat; plow flag set after harvest; cleared by till.
- Guard paths: `PLOW_REQUIRED` in the whole-field plant path; the zoned path bypasses it (PT-1).
- Scheduler/Night: bounded per day.
- Observation: plow alert, rotation warning.
- Recovery: till, rotate, protect clamp.
- Buyer/disposal: as gate 8.
- Ledger/NAV: independent postings per season.
- Exact symbols: `ROTATION_INTERVAL_YEARS` (`crop-quality.ts:1643-1659`),
  `plowObligationResumeDecision`.
- Evidence class: **source-verified**.

## Caveats

- A second season was not run; harness-fault freedom is not claimed.
- The plow obligation is bypassable, so "terminates without harness faults" is not the same as
  "the obligation is enforced".
- Support cost (seed, N, fuel, cure, freight) is separate from viability.
