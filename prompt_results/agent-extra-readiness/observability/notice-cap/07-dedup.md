# Stage 7 — Dedup

**Status: WORKS (LOW ordering caveat).** Distinct events do not collide into one id.
*Evidence: source-verified.*

`uniqueNoticeId` (`core/ids.ts:182-186`) → `uniqueId:134-142` allocates the first free
suffix against the taken set, so repeated bases become `-2`, `-3`, ... and uniqueness is
enforced by `assertStateInvariants`. No fan-out into duplicate ids was found. *source-verified.*

The only caveat is the lexicographic ordering of unpadded suffixes (stage 4), which
affects presentation, not dedup correctness.
