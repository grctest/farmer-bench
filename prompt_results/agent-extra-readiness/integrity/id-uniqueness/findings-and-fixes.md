# Findings and fixes — id uniqueness

Ranked Critical / High / Medium / Low. Evidence classes: source-verified,
committed-artifact, runtime-probed, historical. No runtime probe was run.

Counts: Critical 0, High 0, Medium 1, Low 1.

---

## F-ID-01 — Hub uniqueness sweep omits extended id collections that mint from `array.length + 1`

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
- **Exact fix:** rename to `uniqueAgainst` (or call `uniqueId` directly) and use
  `nextSequenceAfter('POND', ponds, pondHighWater)` for the pond id; if pond ids
  share a namespace with notices, pass the union of the relevant lists.
- **Positive regression:** a pond created after a pond removal gets a new id.
- **Negative regression:** forcing the base to equal an existing notice id must
  yield a suffixed id or be rejected.
