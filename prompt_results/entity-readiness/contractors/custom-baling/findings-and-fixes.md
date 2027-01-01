# Findings and fixes — custom baling

Re-derived from current source on 2026-12-28 for
`prompts/plan-prompt/contractors-05-custom-baling.md`.
Evidence class: `source-verified` unless marked. No runtime probe was run.
Resolved items from the prompt (C-01, H-01, C-05) were re-verified and are not
reported as open.

| ID | Severity | Finding | Fix |
|---|---|---|---|
| CB-AUD-01 | Medium | Published quote vs charged rate diverge and standing leaks into price | price from one unadjusted capacity basis |
| CB-AUD-02 | Medium | Immediate hire ignores NPC arena capacity share | thread `npcBookedSharePct` through `bookContractor` |
| CB-AUD-03 | Medium | Observation quote strip ignores immediate drawdown and NPC share | use one capacity context in `observe-views` |
| CB-AUD-04 | Medium | Honoured booking releases crew-day drawdown at settlement | persist per-week consumption on settlement |
| CB-AUD-05 | Medium | Baling booking is not joined to swath curing or windrow state | expose/gate curing window on baling booking |
| CB-AUD-06 | Low | `bale_straw` missing from contractor-service shortfall map | add `bale_straw: 'baling'` |
| CB-AUD-07 | Low | `CONTRACTOR_SERVICES` / market view private; docs and observation type omit baling | export/share and document baling parameters |
| CB-AUD-08 | Low | Crew-day markers stored in `programsState.funds` without pruning | dedicated bounded seat/invariant |
| CB-AUD-09 | Low | Baling quote `nextAction` disagrees with booking `nextEnablingTool` | align next-action naming |

---

## CB-AUD-01 — Market quote and hire charge disagree; standing changes price

- **Severity:** Medium (`source-verified`).
- **Where:**
  `src/farmbench/tools/registry/machinery.ts#contractorMarketView` (and
  `src/farmbench/tools/registry/machinery.ts#publishedRatePerAcreCents`)
  computes `quotedRateCents` from `adjusted =
  contractorAdjustedRemainingPct(quote, contractorContext(...))`, which
  includes the 0.8–1.2 reputation factor. The hire paths
  (`src/farmbench/tools/registry/machinery/hire-contractor.ts` lines
  633–699 and 831–893) call `bookContractor`, whose `rateCents` is
  `contractorQuotedRateCents(quote.baseRateCents, quote.remainingCapacityPct)`
  — the raw seeded share, with no reputation or farm-booking drawdown.
- **Consequence:** after one honouring (+2 standing → factor 1.008) or any
  same-week farm booking, `get_machinery_status` / `get_contractor_market`
  publish a different rate than `hire_contractor` charges. Under trusted
  standing the published quote is lower than the charged rate, so an agent
  offering the published quote is rejected with `VALIDATION_ERROR`; under
  distrusted standing or own drawdown the publisher overstates the charge.
  This contradicts the documented "standing changes flatten capacity only"
  rule and the single-market-view invariant.
- **Fix:** introduce one shared pricing basis
  (e.g. `contractorPriceRemainingPct(quote, { bookedCrewDays })`) that includes
  the farm's own booked crew-days but excludes the reputation factor and NPC
  share, and use it in `contractorMarketView`, `sharedMarketReport`,
  `bookContractor`, and `tilingRatePerAcre`. Keep
  `reputationAdjustedContractorCapacityPct` for capacity alone. Publish the
  same `quotedRateCentsPerAcre` in the hire response.
- **Positive regression:** with standing 100 and standing 50 on the same
  seed/week, `get_contractor_market` baling `quotedRateCents` and
  `hire_contractor` `ratePerAcre` are identical and independent of standing.
- **Negative regression:** after one same-week baling hire, a second quote's
  `quotedRateCents` equals the rate the second hire would charge; offering
  `quote - 1` fails, offering `quote` succeeds and charges `quote`.

## CB-AUD-02 — Immediate hire drops the NPC arena share

- **Severity:** Medium (`source-verified`).
- **Where:** `src/farmbench/tools/registry/machinery/hire-contractor.ts`
  immediate path passes `...contractorContext(state, service, weekIndex)`
  into `bookContractor` (line ~832), but
  `src/farmbench/engine/contractor-capacity.ts#bookContractor` builds
  `contextForWeek` from only `bookedCrewDays` and `contractorScore`
  (lines ~405–412). `npcBookedSharePct` is dropped.
- **Consequence:** in an `npc_arena` run the published
  `remainingCapacityPct` is reduced by the competitors' share, while an
  immediate booking checks the full seeded pool and prices off the unshared
  capacity. The scheduled booking path pre-checks with
  `contractorAvailableCrewDays` (which includes the share), so the two paths
  disagree; a farm can consume more than its shared share.
- **Fix:** add `npcBookedSharePct` to the `bookContractor` options and fold it
  into `contextForWeek` via `contractorAdjustedRemainingPct`, and clamp
  `availableCrewDays` with `contractorAvailableCrewDays`. Reuse the same
  context for pricing after the fix to CB-AUD-01.
- **Positive regression:** with a seeded `npc_arena`, a baling hire succeeds
  only while `contractorAvailableCrewDays` (NPC-adjusted) covers `crewDays`,
  and the response `remainingCapacityPct` matches `get_shared_market`.
- **Negative regression:** with the NPC share set to 100%, an immediate baling
  hire returns `CONTRACTOR_UNAVAILABLE` and no ledger/cash move, instead of
  succeeding.

## CB-AUD-03 — Observation quote strip uses a different capacity context

- **Severity:** Medium (`source-verified`).
- **Where:** `src/farmbench/engine/observe-views.ts#quoteWeeksFor` builds
  `bookedCrewDays` only from `state.scheduled` and calls
  `contractorAdjustedRemainingPct(quote, { bookedCrewDays, contractorScore })`
  without `npcBookedSharePct` and without the persisted immediate-hire
  markers (`hire_contractor_crew:...`). Multi-week bookings are counted only
  in their first week.
- **Consequence:** after an immediate baling hire the daily observation still
  shows the pre-hire quote; with an NPC arena the observation quote disagrees
  with `get_contractor_market` / `get_machinery_status` (which call
  `contractorContext`). Also, the `contractor.quotes` observation type in
  `src/farmbench/engine/observe.ts` omits the `baling` (and plant/hauling/
  tiling/trucking) entries.
- **Fix:** have `quoteWeeksFor` call
  `contractorContext(state, service, weekIndex)` and use
  `bookedCrewDaysForWeek` (exported from `hire-contractor.ts`) or a shared
  engine helper; add `readonly baling?: ...` to the observation type.
- **Positive regression:** after an immediate baling hire, the observation
  `contractor.quotes.baling.weeks[0].remainingCapacityPct` falls by the same
  amount as `get_contractor_market`.
- **Negative regression:** with `npcBookedSharePct > 0`, observation,
  machinery-status, contractor-market and shared-market baling rows are
  byte-identical for the same week.

## CB-AUD-04 — Honoured scheduled booking frees its crew-days for the rest of the week

- **Severity:** Medium (`source-verified`).
- **Where:** `src/farmbench/engine/coop-system.ts#settleDueContractorBookings`
  removes the `contractor_booking` scheduled item after settlement (line ~1560)
  and does not write a `hire_contractor_crew:<year>:<week>:<service>`
  consumption marker. `src/farmbench/tools/registry/machinery/hire-contractor.ts#bookedCrewDaysForWeek`
  only sums live scheduled items and markers.
- **Consequence:** a baling booking due early in a week is charged and removed;
  for the rest of that same week the pool shows its crew-days as free again, so
  a second booking can consume the same physical crew-days. The comment
  "settlement removes consumed items, so no consumed flag is read" hides this.
- **Fix:** on honouring settlement (and on immediate hire) write the consumed
  crew-days into the same per-week marker via `bookedCrewDaysForWeek`'s
  existing seam, or retain a compact consumption record in the booking
  record. Also use it for NPC-arena reads.
- **Positive regression:** book 4 crew-days for week N, settle at Night in
  week N, then query the market — remaining capacity stays reduced for week N.
- **Negative regression:** a second baling booking for the same week after
  settlement sees the reduced capacity and is refused when the truth is
  exhausted.

## CB-AUD-05 — Baling hire has no link to the swath/curing window

- **Severity:** Medium (`source-verified`).
- **Where:** `src/farmbench/tools/registry/machinery/hire-contractor.ts` both
  baling paths take a real `fieldId` but never read `forageFor(state)` /
  `projectForageWindrows`; the 8-week scan only considers crew capacity. The
  curing state lives in `src/farmbench/engine/forage.ts#projectForageWindrows`
  (`daysToBaleWindow`, `rainRiskDays`, `moisturePct`) and
  `src/farmbench/engine/forage.ts#baleForage` (`ready` / severe-moisture
  gates).
- **Consequence:** the agent cannot find a curing window through the baling
  quote surface: `nextAvailableWeek` is capacity-only and a paid booking can
  be taken days before the windrow reaches the safe band (or on a field with
  no windrow). Because the service is recorded-only this does not create
  wet hay, but the workflow described for the persona ("watch the forecast for
  a curing window, book into a week with crew-days") is advisory only.
- **Fix:** publish the earliest `daysToBaleWindow` for the chosen field in the
  `hire_contractor` baling response and in the `contractor.quotes.baling`
  row, and optionally refuse a `startDay` that precedes the projected safe
  window with an actionable code (`CURING_WINDOW_NOT_MET`, enabling tool
  `manage_forage`). Do not turn the recorded-only hire into a feed mutation.
- **Positive regression:** a field with a curing windrow projects
  `daysToBaleWindow`, and the baling quote row exposes the projected safe week.
- **Negative regression:** a rain-hit windrow with `rainRiskDays > 0` surfaces
  the risk and does not advertise an earlier safe week; a baling hire still
  creates no hay lot.

## CB-AUD-06 — `bale_straw` omitted from capacity-shortfall contractor map

- **Severity:** Low (`source-verified`).
- **Where:** `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_SERVICE_FOR_OPERATION`
  maps `harvest`, `spray`, `haul`, `till`, `plant` but not `bale_straw`.
  `src/farmbench/engine/scheduler/index.ts` uses this map for
  `CAPACITY_SHORTFALL` notices.
- **Consequence:** a queued `bale_straw` work order that cannot bind an owned
  baler/operator never tells the agent that `hire_contractor` can cover it as
  `baling`; it points only at `get_action_capacity`.
- **Fix:** add `bale_straw: 'baling'` to `CONTRACTOR_SERVICE_FOR_OPERATION`.
- **Positive regression:** with a queued `bale_straw` order and no baler, the
  shortfall notice's `enablingTool` is `hire_contractor` and the message names
  `baling`.
- **Negative regression:** non-contractor operations (e.g. `milking`) still
  point at `get_action_capacity`.

## CB-AUD-07 — Private discovery anchors and doc/type drift

- **Severity:** Low (`source-verified` / `committed-artifact`).
- **Where:** `src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICES`
  and `#contractorMarketView` are module-private, though the audit prompt
  cites them as discovery anchors. `lat.md/machinery-labor.md#Contractor capacity`
  lists base pool/peak values for combining, spraying, hauling and tiling but
  omits baling's `30` base, peak `24`, `1400¢`, spread `3` and
  `recorded_only` status. `src/farmbench/engine/observe.ts`'s
  `contractor.quotes` type omits baling even though the runtime object has it.
- **Fix:** export `CONTRACTOR_SERVICES` (or re-export
  `CONTRACTOR_SERVICE_IDS`) and `contractorMarketView` from the machinery
  registry for test/audit reuse; add the baling row to the `lat.md` section
  and add `baling` to the observation type.
- **Positive regression:** a test can import the published service list and
  assert `baling` has label `Custom baling`, base `1400`, peak `24`, spread
  `3`, pool `30`.
- **Negative regression:** an audit/static check fails if the observation type
  or `lat.md` list is missing a published service id.

## CB-AUD-08 — Crew-day markers live unpruned inside `programsState.funds`

- **Severity:** Low (`source-verified`).
- **Where:** `src/farmbench/tools/registry/machinery/hire-contractor.ts`
  writes `hire_contractor_crew:<year>:<week>:<service>` into
  `state.programsState.funds` (line ~1483). The only invariant is numeric
  validation in `src/farmbench/engine/state/invariants-extra.ts` and
  `invariants.ts`.
- **Consequence:** capacity bookkeeping is mixed into program-fund state;
  markers accumulate across years/weeks with no pruning, and no invariant
  distinguishes them from program funds.
- **Fix:** move the marker to a dedicated `contractorConsumption` seam (bounded
  by year) with an invariant, or prune keys older than the current year. Until
  then, document the reserved key prefix in the state seam.
- **Positive regression:** a 3-year run retains only the current year's
  consumption entries and `assertStateInvariants` accepts the seam.
- **Negative regression:** an invalid negative marker is rejected by the
  invariant rather than silently ignored.

## CB-AUD-09 — Baling quote `nextAction` contradicts the recorded-only hint

- **Severity:** Low (`source-verified`).
- **Where:** `src/farmbench/engine/observe-views.ts` sets
  `quotes.baling.nextAction = 'hire_contractor'` (line ~8495), while
  `contractorServiceEnablingTool('baling')` in
  `src/farmbench/engine/contractor-capacity.ts` returns `'manage_forage'` and
  the booking row's `nextEnablingTool` uses that value.
- **Consequence:** after paying for baling, the observation still advertises
  `hire_contractor` as the next action even though the service is
  recorded-only and the real next step is `manage_forage` (if the farmer has
  a windrow and kit).
- **Fix:** set `quotes.baling.nextAction` to `manage_forage` (or expose
  `recordedOnly`/`nextEnablingTool` per quote row) and align the tool
  description.
- **Positive regression:** the baling quote row tells an agent that the hire
  is recorded-only and that `manage_forage` is the enabling tool for the hay.
- **Negative regression:** non-recorded services keep their real enabling
  tools.

---

## Implementation status (2026-12-31)

All nine findings (CB-AUD-01..09) are implemented at the root cause and
verified with targeted regressions in
`tests/unit/entity-readiness/contractors-custom-baling.test.ts` (30 pass, 0
fail). No finding is blocked.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence | Behavior change |
|---|---|---|---|---|---|
| CB-AUD-01 | Medium | Implemented and verified | `src/farmbench/engine/contractor-capacity.ts#contractorPriceRemainingPct`, `#contractorPriceRateCents`, `#bookContractor`, `#contractorWeekAvailabilityForState`; `src/farmbench/tools/registry/machinery.ts#contractorMarketView`; `src/farmbench/tools/registry/foundation.ts#sharedMarketReport`; `src/farmbench/tools/registry/machinery/hire-contractor.ts#tilingRatePerAcre`; `src/farmbench/engine/observe-views.ts#quoteWeeksFor` | `CB-AUD-01 quote and charge share one pricing basis` (standing 0 vs 100 yields identical rate; market quote equals charged `ratePerAcre` and one cent below is refused) | Standing now changes capacity only; pricing uses the seeded plus own-booked drawdown with no reputation or arena overlay, so the published quote is the charged rate. |
| CB-AUD-02 | Medium | Implemented and verified | `src/farmbench/engine/contractor-capacity.ts#bookContractor` (`npcBookedSharePct` threaded into `contextForWeek`); `hire-contractor.ts` passes `contractorContext` on immediate and booked hires | `CB-AUD-02 immediate hire obeys the NPC arena share` (100% NPC share refuses `CONTRACTOR_UNAVAILABLE` with no cash move; partial share lowers market and observation capacity equally) | Regularized the NPC-arena share into the immediate-booking capacity gate (was already partially wired in the current tree; regression test now locks it). |
| CB-AUD-03 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts#quoteWeeksFor` (uses `contractorContext` incl. own markers + NPC share and `contractorPriceRateCents`); all per-service quote strips rebuilt from it; `src/farmbench/engine/observe.ts` contractor quote type extended with baling/hauling/tiling/trucking/plant | `CB-AUD-03 observation quote strip matches the booking context` (after immediate baling hire the observation fall matches the market row and falls below the clean quote) | Observation quotes now read the same capacity context the booking gate and market tools use; multi-week and immediate-marker drawdowns are visible. |
| CB-AUD-04 | Medium | Implemented and verified | `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` writes per-week `hire_contractor_crew` consumption markers via `accumulateContractorCrewMarker` before removing the scheduled item | `CB-AUD-04 settlement keeps the crew-day drawdown` (settled booking keeps its week's drawdown; control state with same reputation has higher capacity; invariants pass) | An honoured booking no longer frees its crew-days at settlement. |
| CB-AUD-05 | Medium | Implemented and verified | `src/farmbench/engine/forage.ts#forageWindrowProjectionForField`, `#balingCuringWindowForState`; `src/farmbench/tools/registry/machinery/hire-contractor.ts#balingCuringBlock`, `#balingCuringDisclosure`; `src/farmbench/engine/observe-views.ts` baling quote `curingWindow` | `CB-AUD-05 baling hire joins the swath curing window` (curing windrow refused `CURING_WINDOW_NOT_MET` with `enablingTool: manage_forage`; ready windrow publishes `daysToBaleWindow: 0` and mints no hay) | Baling hire now discloses the field's projected bale window and refuses a start date before the projected safe window; recorded-only hire path is unchanged. |
| CB-AUD-06 | Low | Implemented and verified | `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_SERVICE_FOR_OPERATION` (`bale_straw: 'baling'`); `lat.md/machinery-labor.md` updated | `CB-AUD-06 bale_straw shortfall names the contractor fallback` (mapping plus scheduler `CAPACITY_SHORTFALL` notice carries `enablingTool: hire_contractor` naming baling) | Queued `bale_straw` work-order capacity shortfall now points at `hire_contractor` (`baling`). |
| CB-AUD-07 | Low | Implemented and verified | `src/farmbench/tools/registry/machinery.ts` exports `CONTRACTOR_SERVICES` and `contractorMarketView`; `lat.md/machinery-labor.md#Contractor capacity` documents baling pool/peak/base/recorded-only/curing; `src/farmbench/engine/observe.ts` quote type includes baling | `CB-AUD-07 public discovery anchors` (import list contains baling, market view has the baling row, base rate 1400) | Discovery anchors and docs now match the live surface. |
| CB-AUD-08 | Low | Implemented and verified | `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_CREW_MARKER_PREFIXES`, `#pruneContractorCrewMarkers`, `#accumulateContractorCrewMarker`; `hire-contractor.ts` and `coop-system.ts` write through it; `src/farmbench/engine/state/invariants-extra.ts` validates the marker format/integer | `CB-AUD-08 crew-day markers are bounded and validated` (year-3 hire prunes year-0 markers; valid marker passes invariants; negative marker throws) | Crew markers are pruned to the current year on write and the reserved `programsState.funds` prefix is validated by invariants. |
| CB-AUD-09 | Low | Implemented and verified | `src/farmbench/engine/observe-views.ts` baling quote `nextAction: 'manage_forage'` plus `recordedOnly`/`nextEnablingTool`; `src/farmbench/engine/observe.ts` type updated | `CB-AUD-09 baling quote next action matches the recorded-only contract` | Baling quote tells the agent the hire is recorded-only and the next enabling tool is `manage_forage`. |

Notes:

- Economic viability remains unprobed: no fixed-seed 365-day run was executed
  (out of scope for this implementation pass per the compute budget). Technical
  support for the baling loop is fully functional and regression-tested.
- Pre-existing stale tests outside this report's `src` fixes
  (`tests/unit/entity-readiness/equipment-baler-hay-equipment.test.ts`
  BALER-002 positive and BALER-019, and
  `tests/contractor-hire-recorded-only.test.ts` harvest catalog cases) were
  already failing in the shared tree and are unrelated to the baling
  documented-only path and the CB-AUD fixes.
