# Gate 06 — Observable and actionable

Cut-window, moisture, combustion, storage, cover, feed, calibration, service, and breakdown alerts disclose cause, severity, ids, deadline, and enabling tool before loss, except combustion-to-worker warning timing.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `get_observation`, field status, inventory, and notice views | `src/farmbench/engine/observe.ts#buildObservation` |
| Registration/availability predicate | Observation tools phase `*` with enablingTool hints to real tools | `src/farmbench/tools/registry/observe.ts#observeToolEntries` |
| Handler | Forage alert builder maps lot, storage, cover, and machine state to notices | `src/farmbench/engine/forage.ts#forageAlerts` |
| Engine mutation | Cut-window, bale-quality, heating, and blocked-result math feed alerts | `src/farmbench/engine/forage.ts#forageCutWindow`, `src/farmbench/engine/forage.ts#forageBaleBlockedNotice` |
| Scheduler/Night caller | Night surfaces severe-moisture and combustion risk before mass loss | `src/farmbench/engine/forage.ts#advanceForageNight` |
| Persisted state | Lot id, moisture, grade, storage kind, cover days, and machine hours published | `src/farmbench/engine/forage.ts#forageCoverDays`, `src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE_CAPACITY_KG` |
| Observation/alert | Moisture, combustion, storage-capacity, feed-cover, calibration, and breakdown notices | `src/farmbench/engine/forage.ts#forageAlerts` |
| Recovery action | Re-cut, storage move, test, supplement, and repair named as enabling tools | `src/farmbench/engine/forage.ts#testForageLot` |
| Buyer/disposal gate | MISSING — no worker-exposure notice tied to heating/combustion handling | MISSING — see F-07-02 |
| Ledger/NAV settlement | Test cost and turnaround disclosed before commitment | `src/farmbench/engine/forage.ts#FORAGE_TEST_COST_CENTS`, `src/farmbench/engine/forage-constants.ts#FORAGE_TEST_TURNAROUND_DAYS` |

Verdict: Partially functional

Evidence class: source-verified
