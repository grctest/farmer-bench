# Stage 5 — Quarantine and replacement

Verdict: **partially functional**
Evidence: source-verified.

## Question
What is the actual public recovery path after a hazard (safe lot via `feed`, `mix_tmr`, or `manage_storage dry|aerate`), and does any public lot-quarantine/hold/disposal action exist?

| Element | Value |
|---|---|
| Safe replacement | `manage_livestock action=feed` with a clean lot; `mix_tmr` (`registry/inputs.ts`, order 51.1); `manage_storage action=dry|aerate` for grain |
| Feed-safety action | `manage_livestock action=manage_feed_safety` (`feedSafetyFollowup`, `registry-livestock-followups.ts:1609`) with `sample`/`hold`/`release`/`dispose`/`replace` |
| Disposal defect | the feed-safety disposal path posts an inverted ledger entry (FH-4) |
| Quarantine | there is a feed-safety hold, but `mix_tmr` mixes source lots into a TMR lot without carrying hazard/quarantine labels, so a held or hazardous ingredient can be laundered into the mixed lot (FH-3) |
| Notice projection | `FEED_HAZARD_LOT` from `feedHazardLotNotice` (`livestock-depth.ts:116-139`) has no observation consumer; damp/spoiled/wet-holding/copper lots are not surfaced by that helper (FH-1) |
| Persisted state | feed-safety records, mixed lot, holds
| Ledger/NAV | disposal posts (incorrectly)
| Invariant | feed/storage seams
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective **partial**; Observable **partial**; Settled **partial**; Repeatable pass.
