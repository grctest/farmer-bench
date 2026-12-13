# Gate 10 — Repeatable and economical (sugar beet)

Verdict: **partial**.

## Trace tuple

- Public action: run a second sugar-beet season with the mandatory plow.
- Handler: rotation pressure (3-year interval), plow flag/till, planting, harvest, clamp.
- Engine mutation: rotation penalty on a repeat; plow flag after harvest; cleared by till.
- Guard paths: `PLOW_REQUIRED` only in the whole-field path; the zoned path bypasses it (SB-1).
- Scheduler/Night: bounded per day.
- Observation: plow alert, rotation warning.
- Recovery: till, rotate, protect clamp.
- Buyer/disposal: as gate 8.
- Ledger/NAV: independent per-season postings.
- Exact symbols: `ROTATION_INTERVAL_YEARS`, `plowObligationResumeDecision`.
- Evidence class: **source-verified**.

## Caveats

- A second season was not run; harness-fault freedom is not claimed.
- Support cost (seed, N, fuel, clamp, freight) is separate from viability.
- The coop fallback and the >1 value cap mean the economic upside is bounded by the market quote
  (SB-3).
