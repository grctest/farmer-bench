# Stage 7 - Dedup

Question: do distinct events collide into one id, or does one event fan out into
misleading duplicates?

**Result: both directions are unguarded in production.** Within one persisted
`state.notices` list the invariant forbids duplicate ids. Across re-emissions
and the synthetic merge there is no live check: recurring events fan out into
`-2`, `-3`, ... twins, and the only twin check runs under an environment flag
against a synthetic key that can never match a real notice.

## What exists

- `src/farmbench/engine/observe-alerts.ts#mergeNoticesById` (lines 4706-4715)
  collapses the persisted + synthetic lists by id, first row wins.
- `src/farmbench/engine/state/invariants.ts` asserts unique ids across
  `state.notices` (`assertUnique(state.notices.map(n => n.id), 'notice')`,
  lines 1394-1397).
- `src/farmbench/core/ids.ts#uniqueNoticeId` (lines 329-340) suffixes on
  collision through `#uniqueId` (lines 270-280).
- `src/farmbench/core/ids.ts#stableNoticeId` (lines 315-327) is the documented
  stable re-emission convention: the id is the event key verbatim.

## M4 - Stable re-emission is not enforced; twins accumulate

- **Evidence:**
  - `stableNoticeId` has exactly one caller:
    `src/farmbench/engine/state/invariants-notice-dedup.ts#assertNoticeStableIdReemission`
    (line 59). No engine subsystem mints a notice through it.
  - `assertNoticeStableIdReemission` is invoked by
    `src/farmbench/engine/tick.ts#runTick` only when
    `FARMBENCH_VALIDATE_SUMMARY === '1'` (lines 18-19, 110-115) - not the default
    - and with the synthetic event key
    `SUMMARY-${yearIndex}-${day}-${phase}` (line 112), not a real notice key.
    The function's twin search (`noticeDedupReport(notices).suffixedTwins.find(f
    => f.eventKey === stable)`) therefore looks for twins of a key no notice
    uses and always passes.
  - Producers using a recurring base with `uniqueNoticeId` mint a new twin on
    every occurrence: `NOTICE-COOP-CALL-PAID`
    (`src/farmbench/tools/registry/finance.ts`, line 2685),
    `NOTICE-CERT-PREMIUM-WITHHELD`
    (`src/farmbench/engine/certifications.ts`, line 1195).
- **Impact:** one event class becomes many notices over a season
  (`NOTICE-COOP-CALL-PAID`, `-2`, `-3`, ...), each consuming a cap slot and
  each looking like a separate event. Combined with the id sort,
  `...-10` is evicted before `...-2` (stage 4).
- **Fix:** mint every notice with `stableNoticeId(eventKey)`; run the
  re-emission assertion on the real notice list in the default summary tier;
  keep `uniqueNoticeId` only for genuinely distinct same-tick events and
  document why each call site needs a suffix.

## L6 - The merged view has no uniqueness invariant

`mergeNoticesById` dedupes persisted + synthetic rows, and `noticeCount` is
computed *after* the merge (stage 5). A collision between a persisted notice and
a synthetic cold-exposure id would silently hide the persisted event from both
the list and the count. No invariant covers the merged view - the hub only sees
`state.notices` - so this is an unguarded seam rather than an observed bug.
Fix: assert merged uniqueness (or namespace synthetic ids) at the
`buildObservationTail` seam.

## L7 - `uniqueNoticeId` is also the generic record-id allocator

Call sites use it for non-notice ids: `SEC-` security controls
(`src/farmbench/engine/farm-security.ts`, line 231), `CART-` assignments
(`src/farmbench/engine/harvest-logistics.ts`, line 100), `POND-` ids
(`src/farmbench/engine/animal-enterprises.ts`, line 1157) and forage inventory
lots (`src/farmbench/engine/forage.ts`, line 706).
`lat.md/core-primitives.md#Identifiers` describes it as the notice-id seam, so
the name and ownership claim are wider than the function. Fix: rename the
generic helper (`uniqueId` is already the implementation) and keep a
notice-specific wrapper.

## A false-positive twin detector

`noticeDedupReport` (`invariants-notice-dedup.ts`, lines 18-47) derives an
event key with `id.replace(/-\d+$/, '')`. Legitimately numbered ids collide:
`NOTICE-TILE-BLOWOUT-F-001-0-120` and `...-121` are two different storms but
both reduce to `...-F-001-0`. The report is advisory (no production caller
outside the flag), but it is the only published twin summary and it cannot
distinguish a suffix twin from a dated event. Fix: compare against the producer's
declared event key, or require `stableNoticeId` so the key is explicit.
