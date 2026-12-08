# Findings and fixes — id uniqueness

Ranked Critical / High / Medium / Low. Evidence classes: source-verified,
committed-artifact, runtime-probed, historical. No runtime probe was run.

Counts: Critical 0, High 0, Medium 1, Low 1. Enhancement pass: unchanged (1 confirmed, 1 corrected, 0 new).

---

## F-ID-01 (Medium, scope corrected) — Hub uniqueness sweep omits extended id collections that mint from `array.length + 1`

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/state/invariants.ts#assertUniqueIds`
  (`1253-1340`); minting sites
  `src/farmbench/engine/value-added-processing.ts:561`,
  `src/farmbench/engine/postharvest.ts:374`,
  `src/farmbench/engine/soil-amendments.ts:309,464`,
  `src/farmbench/engine/intercropping.ts:368`,
  `src/farmbench/engine/advanced-reproduction.ts:188`,
  `src/farmbench/engine/diversified-enterprises.ts:544,646`,
  `src/farmbench/engine/farm-plan.ts:130`,
  `src/farmbench/engine/crop-plan.ts:348`,
  `src/farmbench/engine/imagery.ts:200`,
  `src/farmbench/engine/input-market.ts:850`.
- **Live-caller chain:** `assertStateInvariants` → `assertUniqueIds` checks only
  parcels, machines, term loans, structures, inventory, herds, apiary colonies,
  events, obligations, notices, scheduled items, work orders, fields, leases and
  labour workers. The listed minting sites are not among those collections and
  derive the id suffix from a mutable array's length.
- **Why:** if a collection is pruned (expired batch, sold line, removed order)
  and then rebuilt, `length + 1` can reproduce a previously used id. Because the
  hub does not sweep those collections, the collision is not rejected; it is
  only caught if the relevant per-domain validator happens to assert
  uniqueness. The prompt explicitly targets cross-pivot recycled ids, distinct
  from the already-fixed same-tick notice base.
- **Re-verified:** `src/farmbench/engine/state/invariants.ts:1253-1340`
  (sweep list unchanged) and `:1404-1408` (`assertUnique` message)
  (source-verified); every listed minting site still matches the current tree.
- **Corrected scope (enhancement):** additional `length + 1` id minting sites
  not in the original list: `src/farmbench/engine/compliance.ts:920`
  (`VIOL-<year>-<day>-<violations.length + 1>`),
  `src/farmbench/engine/nutrient-timing.ts:578`
  (mixing-pad spill record from `spills.length + 1`),
  `src/farmbench/engine/operations-log.ts:225-230` (`LOG-...` suffix seeded from
  `log.length + 1`, though it loops until free within the log).
  `src/farmbench/engine/effects.ts:171` also mints `NOTICE-...` from
  `notices.length + 1`, but notices are swept, so a collision there fails loudly
  rather than persisting (source-verified by grep `\.length \+ 1`).
- **Cross-collection note:** the sweep is also per collection, not across
  collections (stage 6). A generic `{name, ids}` registry proposed below should
  assert both within-collection and cross-collection uniqueness, since
  multi-collection resolvers such as `resolveCollateralValueCents`
  (`src/farmbench/engine/lender.ts:709-743`) accept a bare id and search
  machines, structures and lots in order.
- **Exact fix:** add a generic uniqueness assertion over every id-bearing
  extended collection (or a registry of `{name, ids}` accessors) to
  `assertUniqueIds`, and replace `array.length + 1` minting with
  `nextSequenceAfter(prefix, taken, persistedHighWater)` plus a persisted
  high-water mark (the pattern already used in `value-added-processing.ts:780`,
  `transplants.ts:297`, `housing.ts:180`, `farm-security.ts:341`,
  `apiary-gates.ts:43-70`, `scheduler/work-orders.ts:57-65`).
- **Positive regression:** create two value-added lines, dispose one, create a
  third → the third id must differ from both. Negative: force the old
  `length + 1` value and assert the hub throws
  `state contains duplicate <label> IDs`.

---

## F-ID-02 — `uniqueNoticeId` is a generic `uniqueId`; callers pass non-notice lists

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/core/ids.ts#uniqueNoticeId` (`198-203`) →
  `#uniqueId` (`134-143`);
  `src/farmbench/engine/animal-enterprises.ts:1177`.
- **Live-caller chain:** `uniqueNoticeId(base, taken)` builds
  `new Set(taken.map(e => e.id))`; the pond allocator passes
  `[...state.structures, ...ponds]`, not notices.
- **Why:** the name suggests notice-scoped dedup, but dedup is only against the
  caller-supplied list. The pond id base is `POND-<year>-<ponds.length + 1>`, so
  it is safe against structures and ponds but not against any other collection
  (including notices) that might already hold the same string.
- **Re-verified:** `src/farmbench/core/ids.ts:134-143` (`uniqueId`),
  `:198-203` (`uniqueNoticeId`), `src/farmbench/engine/animal-enterprises.ts:1176-1180`
  (pond id against `[...state.structures, ...ponds]`) (source-verified).
- **Improved fix:** `nextSequenceAfter(prefix, taken, highWater)` only avoids
  recycling when a persisted high-water is supplied (`ids.ts:226-242`); there is
  no pond high-water field in `extendedSystems` today, so the fix also needs a
  persisted `pondHighWater` (written with the pond, like
  `apiaryColonyHighWater`). Without it, pruning every pond reuses `POND-...-1`.
  Regression: create two ponds, remove both, create a third - its id must differ
  from the first two.
- **Exact fix:** rename to `uniqueAgainst` (or call `uniqueId` directly) and use
  `nextSequenceAfter('POND', ponds, pondHighWater)` for the pond id; if pond ids
  share a namespace with notices, pass the union of the relevant lists.
- **Positive regression:** a pond created after a pond removal gets a new id.
- **Negative regression:** forcing the base to equal an existing notice id must
  yield a suffixed id or be rejected.

## Enhancement pass summary

| Finding | Original | Disposition |
| --- | --- | --- |
| F-ID-01 | Medium | Corrected (extra minting sites; cross-collection note added to the fix) |
| F-ID-02 | Low | Confirmed; fix improved (needs a persisted pond high-water) |

Counts: 1 confirmed / 1 corrected / 0 invalidated / 0 new. No separate NEW finding was raised because the remaining observations (cross-collection sweep, notice-path callers) are already documented in stage 6 and folded into F-ID-01/F-ID-02. Runtime not re-probed.
