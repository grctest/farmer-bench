# Stage 5 — Notice path

## Question

Does each notice still mint a fresh id through `uniqueNoticeId` after the pivot?

## Intended contract

`lat.md/core-primitives.md#Identifiers:13-15`: `uniqueNoticeId` suffixes repeated notice bases so same-tick notices cannot collide.

## Evidence

- **Source-verified:** `src/farmbench/core/ids.ts#uniqueNoticeId:182-187` → `uniqueId:134-143` (suffix `-2`, `-3`, … against the supplied notice list). It has many live callers (`engine/animal-enterprises.ts:420,465,647,838,933`, `engine/automation.ts:73,180,261,355,457`, `engine/ecosystem-markets.ts:519,548`, etc.).
- **Source-verified gap:** dedup is evaluated against the notice array supplied at mint time; this solves the already-fixed same-tick notice-base crash but does not provide a cross-collection monotonic allocator. The probe did not drive a notice-emitting system after the pivot, so notice freshness post-pivot is source-inferred, not runtime-probed.

## Verdict

**Works for same-tick bases; cross-pivot notice ids were not probed.** No separate finding beyond F1's scope note.
