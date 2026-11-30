# Gate 4 — Propagating (feed/milking)

Real callers reach the whole herd, other rations/lots, shared milking/crew capacity, water, processors and liabilities; spill, fire and neighbor spread paths were not found.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Herd-level ration/milking/health-work orders affecting all head | `src/farmbench/engine/livestock-ration.ts#herdRationStatus`, `src/farmbench/engine/herd-work.ts#HERD_WORK_KINDS` |
| Registration/availability predicate | Ration switch penalty and bunk/sorting gates apply herd-wide | `src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty`, `#sortingWastePct`, `#assessBunkSpace` |
| Handler | Head-weighted tank temperature; herd-wide SCC/mastitis accumulation | `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC`, `#mastitisSccUplift` |
| Engine mutation | Wrong/contaminated ration lowers intake across the herd; missed milking raises herd SCC; cooling lapse spoils the whole tank; one broken asset consumes shared crew/milking capacity | `src/farmbench/engine/livestock-ration.ts#evaluateRation`, `src/farmbench/engine/dairy-operations.ts#dailyMilkKg`, `#missedMilkingFactor`, `#milkSpoilageShare` |
| Scheduler/Night caller | `advanceHerdWorkNight` and health programme spread missed windows across cohorts/lots | `src/farmbench/engine/herd-work.ts#advanceHerdWorkNight`, `src/farmbench/engine/herd-health-programme.ts#dueHealthTasks` |
| Persisted state | Herd health/SCC, ration status, tank inventory, queued work, water/bedding coupling, processor standing, liabilities | `src/farmbench/engine/herd-work.ts#herdWorkCompletionGate`, `src/farmbench/engine/compliance.ts#recordViolation` |
| Observation/alert | Herd-wide health/work/tank alerts | `src/farmbench/engine/herd-health-programme.ts#herdHealthAlerts`, `src/farmbench/engine/herd-work.ts#herdWorkAlerts` |
| Recovery action | Whole-herd ration correction, catch-up milking/health work, tank disposal plus cooler repair | `src/farmbench/engine/herd-health-programme.ts#recordHealthTaskOutcome` |
| Buyer/disposal gate | Downgraded herd output refused/discounted at the processor from the same truth | `src/farmbench/engine/dairy-operations.ts#milkGrade` |
| Ledger/NAV settlement | Herd-wide losses, repair, labor and liabilities settle once into NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

MISSING — feed/milk/waste spill spread caller with containment/cost; MISSING — fire spread to machines/feed/herd; contamination persistence past `assessFeedHazard` flags into stored milk/calves/water is partially traced, not fully. Recorded as F-D2..F-D4.

Verdict: **Partially functional**

Evidence class: source-verified
