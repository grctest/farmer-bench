# Stage 2 — Notice production

**Status: WORKS.** Notices are emitted by systems and marked unique at emit time.
*Evidence: source-verified.*

`src/farmbench/core/ids.ts#uniqueNoticeId:182-186` delegates to `uniqueId:134-142`, which
suffixes a repeated base with `-2`, `-3`, ... so notices emitted in one tick cannot
collide. Invariants enforce uniqueness across the notice id collection
(`invariants.ts#assertStateInvariants`). Emitters use `addNoticeOnce` in system modules
(e.g. `machinery-system.ts:1662`, `scheduler/index.ts:1871-1982`). *source-verified.*

`lat.md/core-primitives.md#Identifiers` documents that repeated notice bases are suffixed
from `-2`. (committed-artifact) No defect at this stage.
