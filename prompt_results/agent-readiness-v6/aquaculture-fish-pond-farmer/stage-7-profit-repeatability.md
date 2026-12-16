# Stage 7 - Profit and repeatability

Verdict: **Technically supported**; **economics provisional**.

Goal: reconcile capital, stocking, care, harvest and sale postings; include the structure and fish lot in both NAV bases; restock and run a second bounded cycle through day 365.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Postings | build capital (structures), stocking/feed, care repairs, harvest labour, sale cash - all through `postLedgerEntry` | source-verified |
| NAV | `scoreFarmRun`/`computeDetailedNav` price pond structures (`pondStructureConditionCents`) and fish inventory in holding and forced bases | source-verified |
| Invariants | `assertExpansionState` (`src/farmbench/engine/state/invariants-extra.ts`) and `assertStateInvariants` validate the pond seam after every mutation/tick | source-verified |
| Repeat cycle | after harvest the pond can be restocked (stocked fields cleared) within the 365-day horizon if the season allows | source-verified |
| Price authority | `PROVISIONAL_REGISTER` `fish-cents-per-lb` (500c/lb), also a source-register constant with a calibration band; `FISH_CENTS_PER_LB` is the fallback (`src/farmbench/engine/animal-enterprises.ts`) | source-verified |
| Economics | 1.5 lb per fingerling over 120 days, grade A 1.1x, ~45% grow-out mortality assumption in the docs; no measured margin | not established |

## Gate results

- Exposed/reachable/executed/effective/observable/settled: pass on the source trace.
- Repeatable: pass structurally.
- Economical: **provisional** - the price is an estimate/low-confidence provisional constant, so no 365-day profit claim can be made.

No findings at this stage.
