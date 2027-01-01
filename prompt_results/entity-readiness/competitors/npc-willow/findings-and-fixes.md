# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/plan-prompt/competitor-04-npc-willow.md`.
Evidence class `source-verified` for every finding below; no runtime probe was run. Prior findings
that were not defects are listed at the end as retracted.

| ID | Severity | Finding | Primary anchor |
|---|---|---|---|
| F-01 | High | `get_shared_market.contractorCapacity` omits the NPC arena share | `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` |
| F-02 | Medium | Annual NAV return band is defined but never disclosed | `src/farmbench/engine/competitor-arena.ts#NPC_ANNUAL_NAV_RETURN_BAND_BPS` |
| F-03 | Medium | `npc-willow`'s 500 elevator units are absorbed by the pooled cap | `src/farmbench/engine/competitor-arena.ts#competitorElevatorQueueUnits` |
| F-04 | Medium | Apiary/pollination contention premise is not modelled for this row | `src/farmbench/catalog/data/competitors/competitors.json` |
| F-05 | Low | Opening NAV carries the arena adjustment in tools but not in `scoreFarmRun` | `src/farmbench/engine/state/nav.ts#navFor` |
| F-06 | Low | `tool-catalog.md` claims `get_shared_market` publishes the clearing price | `lat.md/tool-catalog.md` |
| F-07 | Low | Catalog parcel acreage conflicts with declared acres | `src/farmbench/catalog/data/competitors/competitors.json` |
| F-08 | Low | `'neighbour'` board-source guard has no producer | `src/farmbench/season/reports.ts#tagBoardRows` |

---

## F-01 — `get_shared_market.contractorCapacity` omits the NPC arena share (High)

**Where:** `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` — the
`contractorCapacity: PUBLISHED_CONTRACTOR_SERVICES.map(...)` block (around lines 1025–1046) builds
`contractorAdjustedRemainingPct(quote, { bookedCrewDays, contractorScore })` **without**
`npcBookedSharePct`. The same function's `serviceWeeks` block (around lines 988–1015) and
`get_competitors` (`advanced-systems.ts:3186`, via `contractorContext`) **do** pass it.

**Impact:** on the same response, `get_shared_market.contractor.weeks[].remainingCapacityPct`
shows ~45.45% of the empty-arena capacity, while `get_shared_market.contractorCapacity[].remainingCapacityPct`
shows the full unshared capacity (~100%), and the actual booking gate quotes the lower value. An
agent quoting from `contractorCapacity` sees capacity the arena has already consumed and a rate
that will be refused/different at `hire_contractor`. Because `npc-willow` is part of the 120%
NPC pool, its 10% row contributes to the discrepancy. Observation's per-week contractor rows
(`src/farmbench/engine/observe-views.ts:8133`, `:8220`, `:8248`, `:8282`, `:8319`, `:8355`,
`:8391`) have the same omission.

**Fix:** pass `npcBookedSharePct` (already computed above the block) into the map's context:

```ts
const remainingCapacityPct = contractorAdjustedRemainingPct(quote, {
  bookedCrewDays,
  contractorScore,
  npcBookedSharePct,
});
```

Do the same in the observation contractor-week builders (or reuse `contractorContext` there) so
every surface quotes one arena-adjusted capacity. Add one authority test asserting
`get_shared_market.contractorCapacity[service].remainingCapacityPct` equals the `get_contractor_rate`
gates for that week.

**Regression scenarios**

- *Positive:* fixed-seed state with the arena attached; `get_shared_market` at day 1 calls
  `contractorCapacity` and `contractor.weeks` for the same service/week and the two
  `remainingCapacityPct` values are equal to `get_contractor_rate`; with the arena deleted both
  rise to the empty-arena value.
- *Negative:* a forged/empty arena (`state.competitors` removed) must not change the
  `contractorCapacity` value relative to the same requesting context; a tool response must not
  claim more remaining capacity than `contractorAvailableCrewDays` allows.

---

## F-02 — Annual NAV return band never disclosed (Medium)

**Where:** `src/farmbench/engine/competitor-arena.ts#NPC_ANNUAL_NAV_RETURN_BAND_BPS` (line 118) and
the `get_competitors` payload (`src/farmbench/tools/registry/advanced-systems.ts:3166–3178`).

**Impact:** stage 5 requires the entity's band to be disclosed. The constant is exported and
covered by a committed band test, but nothing in `get_competitors` or observation emits it. The
agent therefore sees a raw relative NAV row with no published economic range to read it against.

**Fix:** add `annualNavReturnBandBps: NPC_ANNUAL_NAV_RETURN_BAND_BPS` (and
`marketReturnBandBps: NPC_MARKET_RETURN_BAND_BPS`) to the `get_competitors` `data` object, or attach
it to `competitorArenaSummary` so both `get_shared_market` and `get_competitors` publish the same
range.

**Regression scenarios**

- *Positive:* `get_competitors` response includes `annualNavReturnBandBps` equal to
  `{min: -5000, max: 35000}` and `marketReturnBandBps: 50`; a second season keeps the same band.
- *Negative:* a caller-supplied band argument must be ignored; without an arena the band field must
  be absent/neutral, not fabricated.

---

## F-03 — npc-willow's 500 elevator units are absorbed by the pooled cap (Medium)

**Where:** `src/farmbench/engine/competitor-arena.ts#competitorElevatorQueueUnits` (lines 215–234)
and `#elevatorSlots` (lines 257–309).

**Impact:** `ownerBookedUnits` sums to 6,000 units, but the pool returns
`min(5000 − floor(5000 / 5), 6000) = 4000`. The three larger competitors alone already sum to 5,500,
so removing `npc-willow`'s 500 units leaves the pooled value at 4,000 (the only change is the
farm-reserve divisor: 3 competitors ⇒ 3,750). Its own booked elevator units therefore do **not**
move the published queue or the arena NAV adjustment; only the row's presence (via the equal-share
divisor) moves them by 250 units / 1 bp. This weakens the "small but nonzero pressure" claim for
this entity.

**Fix (choose one, documented):** (a) make the pooled occupancy reflect owner demand without a hard
cap, e.g. allocate the farm its equal share first and scale the NPC rows proportionally across the
remaining capacity so each row's declared `contractor_capacity_pct` has weight; or (b) keep the cap
but expose `bookedUnitsByOwner` as the marginal authority in every readout that claims arena
pressure and state in `lat.md/events-markets.md` that the queue is capped. Whichever is chosen,
add an assertion that the sum of per-owner marginal contributions equals the pooled delta.

**Regression scenarios**

- *Positive:* with the current catalog, removing `npc-willow` lowers pooled `bookedUnits` by a
  strictly positive amount proportional to its declared share (or the documented cap rule is
  asserted and the per-owner marginal is published).
- *Negative:* a competitor with `contractor_capacity_pct: 0` must not change pooled occupancy;
  total `bookedUnits` must never exceed `capacityUnits − farmReserveUnits`.

---

## F-04 — Apiary/pollination premise is not modelled for npc-willow (Medium)

**Where:** `src/farmbench/catalog/data/competitors/competitors.json` (`npc-willow` has only
`crop_ids: ["alfalfa", "canola"]`); `CompetitorDefinitionSchema`
(`src/farmbench/catalog/schemas.ts:1119`) has no apiary enterprise; the apiary engine
(`src/farmbench/engine/apiary-quality.ts`, `apiary-*.ts`) has no competitor input.

**Impact:** the prompt asks whether "its apiary/forage enterprises" register "apiary/pollination
contention". No such channel exists. The "Willow Creek Apiary" name belongs to a separate community
neighbour (`neighbour-apiary`, `kind: "beekeeper"`, `neighbours.json:29–37`). The committed test
`competitors-elevator-queue.test.ts` "NW-04" asserts the competitor row must *not* contain
"Apiary". Treating the apiary channel as tested/working would overstate the entity.

**Fix:** correct the audit expectation and the design text — either (a) document explicitly in
`lat.md/events-markets.md` and `lat.md/enterprise-economics.md` that competitor rows are crop-only
and apiary/pollination pressure comes from `neighbour-apiary`; or (b) if apiary contention is
genuinely wanted, add an explicit `apiary_hives` field to `CompetitorDefinition` and a consumer in
the pollination settlement, with a gate that only rows declaring hives enter it.

**Regression scenarios**

- *Positive:* a catalog row with an `apiary` enterprise (once added) changes a pollination quote
  only by its declared hive share, and `npc-willow` as a crop-only row changes no apiary number.
- *Negative:* spawning a second `neighbour-apiary` row must not silently create a competitor
  apiary channel; the competitor readout must keep declaring the row crop-only.

---

## F-05 — Opening NAV discrepancy for the arena adjustment (Low)

**Where:** `src/farmbench/engine/state/nav.ts#navFor` (line 38) and
`src/farmbench/tools/registry/observability.ts` (`get_nav_breakdown`, line 1616) apply
`npcCapacityNavAdjustmentCents` to the opening state, while
`src/farmbench/engine/scoring.ts#scoreFarmRun` sets `openingAdjustment = 0` (line 1436) with the
explicit comment that the opening mark must not carry a terminal occupancy fee.

**Impact:** at run open (occupancy 0.80), the agent's `get_nav_breakdown` / `openingNavCents`
reports 16 bps less NAV than the attempt's scored `openingNavCents`. For a $500k farm that is an
$800 discrepancy between the dashboards and the score card.

**Fix:** gate the adjustment in `navFor`/`withNpcCapacityAdjustmentForState` on terminal/settlement
context (or have `get_nav_breakdown` publish both the opening mark and the settlement-adjustment
as separate lines), so `/` tools and `scoreFarmRun` agree.

**Regression scenarios**

- *Positive:* `get_nav_breakdown` at day 1 with an arena returns `npcCapacityAdjustmentCents: 0`
  matching `scoreFarmRun(opening, opening).opening.total`; at terminal it reports the same
  non-zero bucket as the score.
- *Negative:* with no arena (`state.competitors` undefined) both paths return 0 and the same NAV.

---

## F-06 — `tool-catalog.md` claims `get_shared_market` publishes the clearing price (Low)

**Where:** `lat.md/tool-catalog.md:89` says `get_shared_market` registers "(shared clearing price,
NPC supply and farm share)". `sharedMarketReport` (`foundation.ts:965–1068`) emits none of
`totalSupplyBu`, `farmSharePct`, `localBasisCents`, `priceCents`.

**Impact:** documentation drift — `clearSharedMarket` output is published only by `get_competitors`
(`advanced-systems.ts:3150`, `:3174`).

**Fix:** either add `sharedMarketClearing` to `sharedMarketReport` (it already has `state` and
catalog context) or amend the `lat.md/tool-catalog.md` line to say `get_competitors` publishes the
shared clearing projection and `get_shared_market` publishes the capacity/queue view.

**Regression scenarios**

- *Positive:* a doc-reference test (or the existing tool-catalog check) finds every field the prose
  names on the matching tool response; adding the field makes it pass.
- *Negative:* the prose must not claim a field that no tool emits.

---

## F-07 — Catalog parcel acreage conflicts with declared acres (Low)

**Where:** `src/farmbench/catalog/data/competitors/competitors.json` — all four rows including
`npc-willow` (`acres: 60`) declare `starting_parcel_ids: ["hill_quarter_160"]`, and the
`get_competitors` readout resolves `startingParcelAcres: 160` for each (`advanced-systems.ts:3112–3145`).

**Impact:** the published readout for the 60-acre entity shows a 160-acre starting parcel; the
arena economics only read `acres` (in `clearSharedMarket`) and never constrain the parcel. It is a
catalog realism inconsistency and an invitation to misread the entity's scale.

**Fix:** give each row a parcel that matches its `acres` (or add a `starting_parcel_acres` share /
lease fraction), or make the readout return the declared `acres` beside the parcel and document
the mismatch. Keep the parcel in the catalog (the comment says it must stay catalog data).

**Regression scenarios**

- *Positive:* for each competitor, `startingParcelAcres` is consistent with `acres` (or a published
  lease fraction explaining the difference).
- *Negative:* a catalog parcel edit must change `startingParcelAcres` without moving the persisted
  arena state hash.

---

## F-08 — `'neighbour'` board source has no producer (Low)

**Where:** `src/farmbench/season/reports.ts` — `BoardSource` includes `'neighbour'` (line 121),
`tagBoardRows` (line 147) can tag it, but production only calls it with `'official'` and `'audit'`
(lines 370–371). `relativeNavRanking` rows never pass through it.

**Impact:** the "do not mix with official board" discipline is only encoded in a type/helper that
no production path exercises; a future change could append neighbour rows to a board view without
the guard firing. There is no current leak.

**Fix:** either remove `'neighbour'` from `BoardSource` (since relative NAV is a tool readout, not a
board) or add the intended producer (`get_competitors`/report view) and a test asserting
`assertSingleBoardSource` throws on a mixed official+neighbour view.

**Regression scenarios**

- *Positive:* a mixed official + neighbour row list throws `MIXED_BOARD_SOURCES`; a pure neighbour
  list tags every row `'neighbour'`.
- *Negative:* official leaderboard entries are never tagged `'neighbour'`.

---

## Retracted prior findings (historical)

The previous report in this folder listed two Medium findings that were artefacts, not defects:

- ``src/farmbench/tools/registry/advanced-systems.ts#get_competitors`` — `get_competitors` is a
  tool *name* inside `competitorsTool.tool`, not an exported TS symbol. It is registered at
  `advancedSystemsToolEntries` (`advanced-systems.ts:3222`) and reachable through the dispatcher.
- ``src/farmbench/engine/competitor-arena.ts#elevatorSlots`` — a module-private helper by design;
  its state is published via `createCompetitorArenaState`, `advanceCompetitorArenaState`,
  `competitorArenaSummary`, and the observation read.

Both are retracted; the live path / reachability evidence is in `verification.md`.

## Prior resolved findings (prompt note, confirmed present in source)

- Dead farm-NAV lever: `npcCapacityNavAdjustmentCents` (`scoring.ts:1367`) is wired into
  `scoreFarmRun` (`:1439`) and gated on `state.competitors`; no-op without an arena.
- Unwired runner helpers: `shareArenaCapacity`, `clearSharedMarket` and `relativeNavRanking` are
  called on the live `get_competitors` path (`advanced-systems.ts:3103`, `:3150`, `:3156`).
- Single-owner/zero-occupancy: `elevatorSlots` sums every catalog row with per-owner booked units
  (`competitor-arena.ts:265–276`); the canonical competitor tick is installed at run open
  (`facade.ts:314–317`, `dispatcher.ts:462–466`).

---

## Implementation status (2026-12-31)

All eight findings were re-checked against the current tree, completed, and verified with
targeted tests. Only the still-missing surfaces at re-audit time were changed; fixes already
present in the current tree were retained and covered by new npc-willow regressions.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence | Behavior change |
|---|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` (both weekly blocks now call `contractorContext`, one booked-crew-day + NPC-share authority); `src/farmbench/engine/observe-views.ts` (one `contractorCapacityContext` with `npcContractorSharePct` passed to every booking row, eight-week strip, `availableCrewDays` and `nextWeekWithCapacityFor`) | `tests/unit/entity-readiness/npc-willow-readiness.test.ts` F-01; existing `npc-hansen-readiness.test.ts` NH-H1, `competitors-elevator-queue.test.ts` NO-08 and `npc-orchard-readiness.test.ts` NO-10 | `get_shared_market.contractorCapacity`, its `contractor.weeks` block, `get_competitors`, `get_contractor_market`, `hire_contractor` and `get_observation` quote one arena-adjusted remaining capacity, lower than the empty-arena value. |
| F-02 | Medium | Implemented and verified | `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` publishes `navReturnBandBps` (`NPC_ANNUAL_NAV_RETURN_BAND_BPS`) and `marketReturnBandBps` (`NPC_MARKET_RETURN_BAND_BPS`), null without an arena | `tests/unit/entity-readiness/npc-willow-readiness.test.ts` F-02; existing `npc-prairie-readiness.test.ts` FP-01 | Public `get_competitors` payload now discloses the annual range `{min:-5000,max:35000}` and daily band `50`; field name is `navReturnBandBps` (the shared competitor-surface convention). |
| F-03 | Medium | Implemented and verified | `src/farmbench/engine/competitor-arena.ts#allocateBookedUnits` / `#elevatorSlots` / `#competitorArenaSummary` allocate the capped pool across owners by daily occupancy weight; owners reconcile to the slot total | `tests/unit/entity-readiness/npc-willow-readiness.test.ts` F-03; existing `npc-orchard-readiness.test.ts` NO-12 / `npc-prairie-readiness.test.ts` FP-03 | `npc-willow` now receives a positive own slot allocation, removing it lowers pooled booked units, and a zero-share row receives zero units; per-owner rows reconcile to `elevatorBookedUnitsPerDay`. |
| F-04 | Medium | Implemented and verified | `lat.md/events-markets.md` and `lat.md/enterprise-economics.md` now state competitor rows are crop-only and apiary/pollination pressure is not an NPC channel; `neighbour-apiary` is the separate community beekeeper. Catalog row stays crop-only by design | `tests/unit/entity-readiness/npc-willow-readiness.test.ts` F-04; existing `competitors-elevator-queue.test.ts` NW-04 | No competitor apiary channel exists; design expectation is explicitly documented rather than implied. |
| F-05 | Low | Implemented and verified | `src/farmbench/engine/state/nav.ts#navFor` labels `occupancyAdjusted`; `src/farmbench/engine/scoring.ts#scoreFarmRun` keeps the opening mark unadjusted and charges the occupancy fee at settlement; `get_nav_breakdown` / `navSnapshot` agree with `scoreFarmRun` | `tests/unit/entity-readiness/npc-willow-readiness.test.ts` F-05; existing `npc-prairie-readiness.test.ts` FP-04 and `npc-orchard-readiness.test.ts` NO-11 | The opening NAV difference is explicit (`occupancyAdjusted: true`, `components.npcCapacityAdjustmentCents`), not a silent mismatch. |
| F-06 | Low | Implemented and verified | `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` now publishes `sharedMarketClearing` from `clearSharedMarket`, so the `lat.md/tool-catalog.md` claim is true | `tests/unit/entity-readiness/npc-willow-readiness.test.ts` F-06 | `get_shared_market` and `get_competitors` publish the same clearing projection (`priceCents`, `totalNpcSupplyBu`, `farmSharePct`, `projection: true`). |
| F-07 | Low | Implemented and verified | `src/farmbench/catalog/data/competitors/competitors.json` resolves `npc-willow` to `home_place_40` (40 owned vs 60 operated acres); loader rejects starting parcels whose acreage exceeds declared acres; `get_competitors` publishes `operatedAcres`, `ownedAcres` and `startingParcelAcres` | `tests/unit/entity-readiness/npc-willow-readiness.test.ts` F-07; existing `competitors-elevator-queue.test.ts` "starting parcels resolve" | The readout reports both operated and owned acreage; over-claim fails catalog loading (160 ac parcel against 60 declared acres). |
| F-08 | Low | Implemented and verified | `src/farmbench/season/reports.ts` typed `BoardSource` guard (`assertSingleBoardSource`, `joinBoardViews`) retained; no production path mixes neighbour rows into official boards | `tests/unit/season/board-source.test.ts`; `tests/unit/entity-readiness/npc-willow-readiness.test.ts` F-08 | Mixed official+neighbour board views throw `MIXED_BOARD_SOURCES`; neighbour rows tag as `'neighbour'`. `'neighbour'` remains a typed board and is not produced by official/audit paths. |

No finding is left partially implemented or as follow-up work.
