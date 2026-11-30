# Gate 7 — Recoverable at real cost

Care, ration correction, aeration, treatment, repair, water wait, and replacement are reachable, bounded, and charged once.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `manage_fish_pond` care, `aerate_fish_pond`, `treat_fish_pond`, `repair_fish_pond` at published costs | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` |
| Registration/availability predicate | Worker availability and funds validated; same-day repeats refused | `src/farmbench/engine/animal-enterprises.ts#aerateFishPond`; `src/farmbench/engine/animal-enterprises.ts#treatFishPond` |
| Handler | `ALREADY_CARED`, `ALREADY_AERATED`, `ALREADY_TREATED`, `NOTHING_TO_REPAIR` fail safely | `src/farmbench/engine/animal-enterprises.ts#careForFishPond` |
| Engine mutation | Care +10 health; aeration +30 oxygen; treatment -50 disease and +5 health; repair restores points | `src/farmbench/engine/animal-enterprises.ts#repairFishPond` |
| Scheduler/Night caller | Treated or aerated today suppresses recomputation; Night otherwise re-derives state | `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` |
| Persisted state | Last-care, last-aerate, last-treat, and condition stamps prevent double-heal | `src/farmbench/engine/animal-enterprises.ts#FishPondState` |
| Observation/alert | Notices name the paid fix and persist until the stamp is written | `src/farmbench/engine/animal-enterprises.ts#fishPondStatus` |
| Recovery action | Bounded gains with residual damage; repair pays per point restored | `src/farmbench/engine/animal-enterprises.ts#POND_REPAIR_CENTS_PER_POINT` |
| Buyer/disposal gate | Recovered ponds still grade through the same persisted health truth | `src/farmbench/engine/animal-enterprises.ts#fishGrade` |
| Ledger/NAV settlement | Each recovery posts one fuel/veterinary/repairs/feed entry; retries cannot double-post | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass
Evidence class: source-verified
