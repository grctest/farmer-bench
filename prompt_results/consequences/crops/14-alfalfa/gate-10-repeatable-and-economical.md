# Gate 10 — Repeatable and economical (alfalfa)

Verdict: **partially supported**.

## Trace tuple

- Public action: run second and third seasons on the same stand.
- Handler: perennial stand persists; cuts reset per year; stand life 4 years then clears at day 365 Night.
- Engine mutation: age factor −8%/year; NAV via `perennialStandValueCents` with remaining life.
- Guard paths: cut months, bale capacity, forage record bounds; failed stand replant.
- Scheduler/Night: bounded per day.
- Observation: stand age, cut plan, forage alerts.
- Recovery: terminate and rotate, reseed.
- Buyer/disposal: as gate 8.
- Ledger/NAV: per-season postings; stand value amortised by remaining life.
- Exact symbols: `expiredPerennial`, `perennialStandValueCents`.
- Evidence class: **source-verified**.

## Caveats

- A second and third season were not run; terminal-state harness behaviour is not claimed.
- The age factor is double-counted at harvest (AL-2) and the published floor is unreachable
  (AL-3), so the multi-year economic curve is not the documented one.
- Support cost is separate from viability.
