# Findings and fixes — 10 zone observability settlement

Fixed setup: seed 42, standard diversified farm, 365 days; runtime not re-probed. Each finding
cites a file/symbol pair and its live-caller chain.

## Critical

None.

## High

None.

## Medium

### F10-01 (Medium, scope extended) Harvest zone is marked committed but silently not harvested
- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` harvest case
  (`:433-447`), called from `src/farmbench/engine/scheduler/index.ts:1084` after
  `applyZoneCompletion` (`:1064`)
- **Why:** `applyZoneCompletion` sets the zone commit bit first. The harvest effect then returns
  `state` unchanged when `isZoneHarvestReady` is false or `isZonePhiBlocked` is true
  (`crop-zone-commit.ts:438-447`). Because the bit is already set, the zone will never be
  harvested by that order and the agent receives no settlement-time notice (the booking-time
  notice is the only signal). A whole-field harvest booked when no zone was ripe
  (`registry-work-order-harvest.ts:724-725`) can thus settle zero lots.
- **Re-verified:** `crop-zone-commit.ts:438-447` (two early returns) and
  `scheduler/index.ts:1064-1090` (bit committed at `:1071` before the DE call at `:1084`);
  `ZONE_COMPLETE` is emitted for the zone regardless (`scheduler/zone-commit.ts:85-95`,
  pushed at `scheduler/index.ts:1074-1076`) (source-verified).
- **Scope correction:** the silent post-commit exits are not only maturity/PHI. The same harvest
  branch also returns `state` unchanged after the bit is set when the zone is missing
  (`:435-436`), when no `cropId` can be resolved (`:448-450`), when the reference price is
  non-finite or `<= 0` (`:452-456`), and when the flower quality overlay is incomplete
  (`:475-482`). Failed stands (`ZONE_FAILED`) reach the branch through `isZoneHarvestReady`
  returning false. All of these produce a committed zone with no lot and no notice.
- **Exact fix:** in the harvest branch, when the zone is skipped, emit a zone outcome notice
  (e.g. `ZONE_SETTLE_SKIPPED` with `ZONE_NOT_MATURE`/`ZONE_PHI_BLOCKED`) and do not commit the
  bit for that zone (return the order unchanged), or revalidate in `newlyCompletedZones` before
  committing.
- **Improved fix:** `applyZoneDECommit` returns only `FarmState`, so the harvest branch cannot
  "return the order unchanged" as written. Change the contract to return a structured
  `{ state, applied: boolean, code?: 'ZONE_NOT_MATURE' | 'ZONE_PHI_BLOCKED' | 'ZONE_FAILED' | 'ZONE_UNVALUED' }`,
  call it before `commitZone` in `scheduler/index.ts:1059-1091`, commit the bit only when
  `applied` (or when the op is not D/E), and push a persisted `NoticeState` plus an effect event
  on a skip. Revalidating inside `newlyCompletedZones` (`scheduler/work-orders.ts:1328`) is the
  wrong layer: it is pure progress bookkeeping and has no clock/stand access. Regression
  scenarios: (positive) a whole-field harvest with one immature zone leaves that zone
  uncommitted, emits one `ZONE_SETTLE_SKIPPED` notice, and a later order harvests it exactly
  once; (negative) a ready zone stays byte-identical in lots, residue and history, and the
  order still completes when every zone applies.
- **Positive regression scenario:** book a whole-field harvest with one immature zone; after the
  order completes assert the immature zone is still uncommitted and a skip notice is present.
- **Negative regression scenario:** a ready zone harvests exactly once and its lot appears once.

## Low

### F10-02 Redundant second `commitZone` after `applyZoneCompletion`
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `scheduler/index.ts:1071`
- **Why:** `applyZoneCompletion` already returns `order: commitZone(order, zoneId)`
  (`zone-commit.ts:92`), but the caller discards it and commits `committed` again. Idempotent,
  so no double count, but it hides the authoritative return value.
- **Re-verified:** `scheduler/index.ts:1064-1071`, `scheduler/zone-commit.ts:90-95`
  (source-verified).
- **Exact fix:** `committed = result.order;` and drop the extra `commitZone` call.
- **Positive regression scenario:** `committedZones` contains each zone once.
- **Negative regression scenario:** no zone is dropped.

### F10-03 A harvest with no ripe zone books every requested zone
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `tools/registry-work-order-harvest.ts:720-727`
- **Why:** `bookedIds = harvestable.length > 0 ? harvestable : scope.zoneIds` books even when
  nothing is harvestable, which combined with F10-01 produces a committed-but-empty settlement.
- **Re-verified:** `registry-work-order-harvest.ts:720-727` (source-verified). The fallback is
  reachable only in whole-field scope; zoned scope returns the blocked line first
  (`:710-718`).
- **Exact fix:** refuse with `ZONE_NOT_MATURE` when `harvestable` is empty (or keep the booking
  but fix F10-01).
- **Positive regression scenario:** all-immature harvest is refused or fully explained.
- **Negative regression scenario:** a mixed field still books the ripe subset.

### F10-04 Mixed-field notice is response-only, not persisted
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `registry-work-order-harvest.ts:948-970` (and planting analogue)
- **Why:** `mixedFieldNotice` is placed in `data.notices`, not `state.notices`, so it is not
  available in later turns or in the observation. A skipped zone can be forgotten.
- **Re-verified:** `registry-work-order-harvest.ts:948-970` returns the notice only in the tool
  result (source-verified); `state.notices` is the persisted `NoticeState[]`
  (`engine/state/record-state.ts:33-43`, `types.ts:404`) and agronomy already appends to it
  (`agronomy.ts:2198`), so a persisted notice is an established pattern, not a new mechanism.
- **Exact fix:** also push the notice into the order/state notices (with an enabling tool).
- **Positive regression scenario:** the notice appears in `get_notices` after booking.
- **Negative regression scenario:** no duplicate notice.

### F10-05 Plant/harvest effect spans two functions
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `scheduler/zone-commit.ts#applyZoneCompletion` and
  `crop-zone-commit.ts#applyZoneDECommit`
- **Why:** the commit bit is owned by one function and the agronomic effect by another; the
  idempotency contract is split across a call boundary. A DE exception aborts the tick but the
  in-memory order is already committed (not persisted until tick return).
- **Re-verified:** `scheduler/index.ts:1056-1098` sets `committed`/`byId` before
  `applyZoneDECommit` at `:1084`; the DE branch re-throws wrapped errors
  (`crop-zone-commit.ts:420-430, 572-577, 711-716, 742-750`) (source-verified).
- **Exact fix:** pass the committed order into the DE commit and document the ordering contract
  (already partly documented at `crop-zone-commit.ts:186-190`).
- **Positive regression scenario:** a thrown DE commit leaves persisted state unchanged.
- **Negative regression scenario:** normal commit applies exactly once.

## New findings (enhancement pass)

### NEW-01 Zone harvest lot id collides across harvest events (same field/zone/crop)
- **Severity:** High (harness crash on reach; the canonical soybean report grades the same root cause Critical)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/crop-zones.ts#harvestZone` lot id
  (`crop-zones.ts:1131`: `L-${fieldId}-${zoneId}-${cropId}[-cutN]`), appended by
  `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (`crop-zone-commit.ts:537-556`),
  and rejected by `src/farmbench/engine/state/invariants.ts#assertUniqueIds`
  (`invariants.ts:1270-1273`).
- **Why:** the id carries no year or harvest sequence (only flower cut number). If a lot from an
  earlier harvest of the same zone and crop is still unsold (carried over a season, or a zone
  re-planted after a failed stand), the next zone harvest appends a second inventory row with
  the same id. `assertUniqueIds` then throws `TypeError` at tick end, i.e. a harness crash. The
  original report never exercised the lot-identity side of "exactly once".
- **Fix:** give the lot a unique settlement key, e.g.
  `L-${fieldId}-${zoneId}-${cropId}-${yearIndex}-${harvestSeq}` where `harvestSeq` is a
  per-zone-persisted counter (or reuse `postLedgerOnce`-style domain keys). Fix centrally in
  `harvestZone`, not per caller. Canonical issue: `SBA-02` in the soybean report - apply one fix
  and close both.
- **Positive regression scenario:** harvest a zone, keep the lot, replant and harvest the same
  zone/crop again; both lots exist with distinct ids and invariants pass.
- **Negative regression scenario:** two different zones of the same field/crop still get
  distinct ids, and a single harvest keeps its existing id shape for flower cuts.

### NEW-02 Zoned harvest bypasses grain settlement (moisture, drying, quality, nutrient export)
- **Severity:** High
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` harvest case
  calls `harvestZone` (`crop-zone-commit.ts:488-500`); `harvestZone` reads
  `input.moisturePct ?? null` and `input.combineLossPct ?? 0` (`crop-zones.ts:1082, 1092`),
  grades with a 13.5% default (`crop-zones.ts:1123`), and never settles drying or nutrient
  export. Compare the whole-field path in
  `src/farmbench/engine/crop-completion-harvest.ts` (drydown, moisture discount, drying) and
  `src/farmbench/engine/crop-nutrients.ts` (harvest nutrient export).
- **Why:** a zone harvested at real moisture is graded as if 13.5%, pays no drying cost, no
  excess-moisture discount, no DON/sprout/quality settlement and removes no nutrients. The lot
  is materially over-valued and the soil book keeps nutrients the crop removed. The original
  report only checked that a lot appears, not that it is settled with the same terms as the
  whole-field path.
- **Fix:** route the zone harvest through the same settlement helper as the whole-field path
  (one settlement owner), passing the zone's realized moisture, test weight, quality overlay and
  acres; apply nutrient export to the zone's soil slice. Do not add a per-crop branch. Canonical
  issues: `SBA-01`, `CAN-01`, `SUF-01`, `WW-C02` - one shared fix closes all of them plus this
  report.
- **Positive regression scenario:** harvest a zone at 18% moisture; lot value equals the
  whole-field settlement at 18%, drying cost is charged once, and zone soil N/P/K drop by the
  exported amount.
- **Negative regression scenario:** a dry 13.5% zone lot is byte-identical to today's value and
  no double drying cost is charged when the lot is later sold.

## Enhancement pass summary

| ID | Disposition | Note |
|---|---|---|
| F10-01 | Corrected | Mechanism confirmed at `crop-zone-commit.ts:438-447`; scope extended to all post-commit early returns; fix improved (DE commit cannot uncommit the order). |
| F10-02 | Confirmed | `scheduler/index.ts:1071` redundant but idempotent. |
| F10-03 | Confirmed | `registry-work-order-harvest.ts:725`; whole-field scope only. |
| F10-04 | Confirmed | `registry-work-order-harvest.ts:970` response-only notice. |
| F10-05 | Confirmed | Split idempotency contract across `scheduler/index.ts:1056-1098`. |
| NEW-01 | New | Lot id not unique per harvest event; canonical `SBA-02`. |
| NEW-02 | New | Zone harvest bypasses grain settlement; canonical `SBA-01`/`CAN-01`/`SUF-01`/`WW-C02`. |

Counts: 4 confirmed, 1 corrected, 0 invalidated, 2 new. No finding was superseded or needed
runtime probing; every claim above is source-verified.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-FUTURES-MARK` - Futures mark uses the entry quote (single price authority). Source: `engine/markets.ts; tools/registry/markets.ts; engine/market-system.ts`. Test: `tests/unit/engine/enh-futures-mark.test.ts`.
- `FIX-ZONE-LOTID` - Zone harvest lot ids are year-scoped. Source: `engine/crop-zones.ts`. Test: `tests/unit/engine/enh-zone-lot-id.test.ts`.
- `FIX-ZONED-SETTLE` - Zoned harvest settles moisture/grade/combine/storage/straw/nutrients like whole-field. Source: `engine/crop-zones.ts; engine/crop-zone-commit.ts; engine/crop-completion.ts`. Test: `tests/unit/engine/enh-zoned-harvest-settlement.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
