# Findings and fixes — nuisance-complaint farmer

Re-derived on 2026-12-28 from current `src/` and `lat.md/` plus seven fixed-seed
dispatcher probes (seed 1). Evidence classes: `source-verified` for code reads,
`runtime-probed` where a stored output under `probes/` is cited.

Severity-ranked.

## Medium

### F1 — Noise complaint fires on completed work orders (`'completed'` typo)

`causalComplaintSignals` (`src/farmbench/engine/community.ts:1294`) tests
`order.status !== 'cancelled' && order.status !== 'completed'`. The real
completion literal in `WORK_ORDER_STATUSES` (`scheduler/work-orders.ts:135`) is
`'complete'`. Every completed harvest/till/mow_forage order therefore keeps the
noise predicate true and raises a new `COMPLAINT_NOISE` every 7 days.
Runtime proof: a `status: 'complete'` harvest order produced a noise complaint
(`probes/probe-recording.seed1.out`).

**Fix:** in `src/farmbench/engine/community.ts:1294`, change `'completed'` to
`'complete'` (and optionally exclude `'failed'`); better, check a documented
night-time work flag rather than any open order.

### F2 — Event-path complaint targets use `neighbours[0]` instead of the kind target

`applyCommunityComplaintEvents` (`src/farmbench/engine/community.ts:1758`)
selects `kind === 'drift' || kind === 'runoff' ? nearestSensitiveNeighbour(next)
: (next.neighbours ?? [])[0]`. The causal path uses `complaintTargetForKind`
("noise → town", "trespass → farm/town"). On seed 1 a catalog noise event
therefore docked Hansen Family Farm (0.8 km) while a causal noise complaint
docked Milltown (2.5 km) (`probes/probe-taxonomy.seed1.out` vs
`probes/probe-recording.seed1.out`).

**Fix:** in `src/farmbench/engine/community.ts:1758`, compute
`const target = complaintTargetForKind(next, kind)` for every kind (crop_damage
already needs a field-aware nearest neighbour).

### F3 — `respond_to_complaint` schema requires a neighbour id

The observation and alert hand the agent only a `complaintId`; the generated
schema (`REQUIRED_TOOL_ARGS.respond_to_complaint`,
`src/farmbench/tools/registry.ts:621`) requires
`neighbourId|neighbour_id|counterpartyId|counterparty_id`, so a
`{complaintId}` call fails `VALIDATION_ERROR` even though
`tools/registry/community.ts:1816` resolves `persistedNeighbourId` from the
record/notice (`probes/probe-recording.seed1.out`).

**Fix:** in `src/farmbench/tools/registry.ts:621`, make the required alternative
for `respond_to_complaint` `['complaintId','complaint_id','noticeId']` (or drop
the required group); add those keys to `TOOL_ARG_KEYS_BY_NAME` in
`input-schema-fallbacks.ts`.

### F4 — `get_reputation` whole-graph read is unreachable

`get_reputation` documents and implements a no-id whole-graph read
(`src/farmbench/tools/registry/community.ts:471`) but
`REQUIRED_TOOL_ARGS.get_reputation` (`src/farmbench/tools/registry.ts:613`)
requires an id, so a no-argument call returns `VALIDATION_ERROR` and that branch
is dead (`probes/probe-orientation.seed1.out`).

**Fix:** remove `get_reputation` from `REQUIRED_TOOL_ARGS` in
`src/farmbench/tools/registry.ts:613`.

## Low

### F5 — `nearestSensitiveNeighbour` drops drift-exposed adjacent farms

`neighbourIsDriftExposed` admits a crop-matched farm, but
`nearestSensitiveNeighbour` (`src/farmbench/engine/community.ts:1151`) filters
plain `farm`s out. Seed 1's `neighbour-hansen` (corn, 0.8 km) is drift-exposed to
corn yet never selected; event/causal drift complaints always land on the creek
(`probes/probe-proximity.seed1.out`).

**Fix:** either include crop-matched farms in `nearestSensitiveNeighbour` or add
a `nearestDriftExposedNeighbour(state, cropId)` used by the drift/runoff event
and causal selection.

### F6 — Wildlife crop-damage complaints land on a water body

`applyWildlifeNightComplaints` (`src/farmbench/engine/community.ts:1647`) uses
`nearestSensitiveNeighbour(updated) ?? neighbours[0]` regardless of which field
was damaged; on seed 1 a deer-damaged corn field files a `crop_damage` complaint
by Cedar Creek (`probes/probe-proximity.seed1.out`).

**Fix:** pick the nearest neighbour to the damaged field (`distanceKm`/bearing
relative to the field centre) and exclude water-body neighbours from
crop-damage parties.

### F7 — Event severity is ignored for complaint magnitude

`applyCommunityComplaintEvents` passes `event.severity` (a string) to
`eventMagnitude(eventId, severity)` without `rawSeverity`
(`community.ts:1763`); `eventMagnitude` returns the band midpoint whenever an
event id has a band (`events-breadth.ts:56`). Low/medium/high catalog events
dock identically.

**Fix:** map `event.severity` to a numeric `rawSeverity` (e.g. low 0.25, medium
0.5, high 0.75) and pass it through, or document the flat band.

### F8 — Fixed 7-day dedup collapses repeated nuisances

The causal/wildlife/security notice checks and `file_complaint`'s record id
suppress repeat complaints of the same kind on the same/adjacent days
(`community.ts:1773`, `:1794`, `:1696`). Consecutive spills produce one dock per
week.

**Fix:** if repeat nuisances should compound, key the notice by the source
counter (e.g. spill id) rather than a rolling day window, and cap the number of
applications per season.

### F9 — Observation neighbour rows omit `complaints`

`projectExternalities` (`src/farmbench/engine/observe-views.ts:3127`) emits
`standing` but not `complaints`; the count exists only in `standingLedger` and
`get_community`.

**Fix:** add `complaints: neighbour.complaints` to the `externalities.neighbours`
row.

### F10 — Complaint kinds are not discoverable from state reads

Neither `get_community` nor `get_observation` lists the six kinds; only the
`file_complaint` description and the `VALIDATION_ERROR.validKinds` do.

**Fix:** add `complaintKinds: [...COMMUNITY_COMPLAINT_KINDS]` to
`communityObservationBlock` (`community.ts:1520`) and `communityReport`
(`community.ts:457`).

### F11 — `file_complaint` has no proximity gate

`file_complaint` accepts a complaint against any neighbour id, including
`neighbour-coop` at 4.2 km (`probes/probe-proximity.seed1.out`).

**Fix:** if spatial plausibility matters, gate `file_complaint` on the same
`DRIFT_KIND_MAX_DISTANCE_KM`/adjacency radius that the engine uses.

### F12 — Dead export `communityStandingNavHint`

Exported at `src/farmbench/engine/community.ts:1865` with zero callers in `src/`.

**Fix:** delete it or use it in the observation rather than a bare export.

## Info

### I1 — Spray standing pricing is opt-in (off in default runs)

`pricedSprayStandingMultiplier` is only applied to spray work orders when
`runConfig.sprayStandingPricingEnabled` is true (`run-config.ts:342`, CLI
`--spray-standing-pricing`). Default runs get no complaint-driven spray cost.

### I2 — Standing NAV credit is book-only

`environmentalQuality: 1` in the holding haircut table but `0` in
`FORCED_LIQUIDATION_HAIRCUTS` (`scoring.ts:1180`), so a good-standing credit
vanishes in the forced-liquidation basis.

### I3 — Complaint kinds are one economic lever

All six kinds dock standing (5–7 points); there is no per-kind fine, access
block, contract change or repair requirement.

### I4 — Trade/lease sign is mixed

A lower neighbour standing raises the neighbour's *buy* terms multiplier
(cheaper inputs) and lowers their lease-auction bid (`lease-engine.ts:859`) while
lowering the standing NAV book and sale multiplier. The net edge is unpublished.

## Implementation status

Implemented 2026-12-30. Every finding was re-checked against the current source;
no item is blocked.

| ID | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| F1 | Medium | Implemented and verified | `community.ts#causalComplaintSignals` excludes `complete`/`failed` | `nuisance-complaint-remediation.test.ts` F1 |
| F2 | Medium | Implemented and verified | `community.ts#applyCommunityComplaintEvents` uses `complaintTargetForKind` | F2 tests (drift/noise/odour targets) |
| F3 | Medium | Implemented and verified | `registry.ts#REQUIRED_TOOL_ARGS.respond_to_complaint` accepts `complaintId`/`noticeId` | F3 test + `validateToolArgs` |
| F4 | Medium | Implemented and verified | `registry.ts` removed `get_reputation` required group | F4 test + `final-cross-codes-schema.test.ts` |
| F5 | Low | Implemented and verified | `community.ts#nearestSensitiveNeighbour`, `#nearestDriftExposedNeighbour` | F5 tests |
| F6 | Low | Implemented and verified | `community.ts#nearestCropAdjacentNeighbour`, `#applyWildlifeNightComplaints` | F6 test |
| F7 | Low | Implemented and verified | `community.ts#eventSeverityRaw` + `eventMagnitude(..., rawSeverity)` | F7 test |
| F8 | Low | Implemented and verified | `community.ts` day-keyed notices + per-season caps (`MAX_*_PER_SEASON`) | F8 test |
| F9 | Low | Implemented and verified | `observe-views.ts#projectExternalities` emits `complaints`; `observe.ts` type | F9 test |
| F10 | Low | Implemented and verified | `community.ts#communityReport`/`communityObservationBlock` publish `complaintKinds` | F10 test |
| F11 | Low | Implemented and verified | `registry/community.ts#file_complaint` enforces `DRIFT_KIND_MAX_DISTANCE_KM` (`OUT_OF_RANGE`) | F11 test |
| F12 | Low | Implemented and verified | deleted `communityStandingNavHint` | `biome check` / build surface |
| I1 | Info | Documented (opt-in by design) | `sprayBillPricing` / `--spray-standing-pricing` | Existing opt-in flag documented in lat.md |
| I2 | Info | Documented (book-only by design) | `scoring.ts#FORCED_LIQUIDATION_HAIRCUTS` | `standingEconomics` publishes NAV book semantics |
| I3 | Info | Documented (one lever by design) | `community.ts#complaintStandingDelta` | `standingEconomics` published |
| I4 | Info | Implemented and verified | `standingsEconomics` publishes NAV + sale/terms/lease signs; `coopPremium` in `communityReport` | F9/F10 test |

Note: `tests/unit/engine/nuisance-complaint-remediation.test.ts` is the new
targeted regression file. Some unrelated pre-existing failures (e.g.
`LOT_BLOCKED` code registration, `refinance_loan.loanId` schema projection,
labour-night fixtures) were observed and left untouched.
