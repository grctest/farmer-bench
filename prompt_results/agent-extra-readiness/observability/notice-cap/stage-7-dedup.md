# Stage 7: Dedup

Check that distinct events do not collide into one id or fan out into misleading duplicates.

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| collision within one list is suffixed | Pass | `uniqueId` `ids.ts:134-143` | source-verified |
| docs promise suffix from `-2` | Pass | `lat.md/core-primitives.md` Identifiers | source-verified |
| stable id path for identical event key | Pass | `stableNoticeId` `ids.ts:185-190` | source-verified |
| cross-emitter collision in one tick | Not proven | each emitter suffixes against the list it is given; concurrent emitters were not traced exhaustively | source-verified (partial) |

## Stage trace

- Tool/schema: notice `id`.
- Handler: `uniqueNoticeId(base, notices)` (`ids.ts:198-203`).
- Observation/alert: suffixing prevents duplicates inside one accumulating list; re-emission of the same key is deduped by `stableNoticeId` where callers check it (`storage-logistics.ts:475`, `forage.ts:612`).
- Ledger/NAV: n/a.

No collision or misleading fan-out was demonstrated. The suffix is based on the current list, so callers that merge independently built lists are the residual risk (not re-probed).

**Stage verdict: fully functional for traced callers; merge-time collisions not verified.**
