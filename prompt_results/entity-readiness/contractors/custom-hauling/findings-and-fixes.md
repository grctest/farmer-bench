# Findings and fixes

Findings re-derived from the current tree on 2026-12-28 for `prompts/plan-prompt/contractors-03-custom-hauling.md`. Evidence labels:

- **source-verified** — current `src/` path/symbol.
- **runtime-probed** — `probes/probe-hauling.ts` / `probes/probe-hauling-output.json`, seed `contractors-custom-hauling-probe-2026-12-28`.
- **committed-artifact** — existing test/artifact, not executed in this audit.
- **historical** — prior prompt/notes, not current evidence.

No source, test, catalog, configuration or `lat.md/` file was modified.

## Severity summary

| Id | Severity | Title | Evidence |
|---|---|---|---|
| F-01 | Low | `CONTRACTOR_SERVICES` is not exported | source-verified, committed-artifact |
| F-02 | High | Booking gate ignores the NPC arena contractor share | source-verified, runtime-probed |
| F-03 | High | Displayed quote and charged rate use different capacity bases | source-verified, runtime-probed |
| F-04 | Medium | `get_shared_market` publishes a different hauling capacity/price from the other read tools | source-verified, runtime-probed |
| F-05 | Medium | Observation booking capacity uses a different basis from the market quote | source-verified, runtime-probed |
| F-06 | Medium | An in-horizon `startDay` can carry `endDay` beyond the 8-week bookable window | source-verified, runtime-probed |
| F-07 | Low | The prompt's 9-week booking-scan intent is implemented as an 8-week window | source-verified, committed-artifact |
| F-08 | Medium | No hauling-specific observation alert names the recorded-only next action | source-verified |
| F-09 | Low | Immediate hauling hire requires and echoes grain-lot fields even though nothing moves | source-verified, runtime-probed |
| F-10 | Low | Late-year quote scans keep the old `yearIndex` when `weekIndex` passes 52 | source-verified |
| F-11 | Low | Contractor-booking invariant comment does not match the minted id and omits spec checks | source-verified |

---

## F-01 — `CONTRACTOR_SERVICES` is not exported (Low)

- **Source:** `src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICES` (line 413) is a module-local array. The canonical exported list is `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_SERVICE_IDS`; display names are in `#CONTRACTOR_SERVICE_LABELS`.
- **Why it matters:** the prompt names `CONTRACTOR_SERVICES` as a discovery symbol; operators or tests cannot import the array named in the audit prompt. The runtime surface is still correct (all nine service ids are present).
- **Evidence:** `source-verified`; the pre-existing static pass recorded the same unexported symbol (`committed-artifact`).
- **Fix:** export `CONTRACTOR_SERVICES` from `machinery.ts` (or re-export `CONTRACTOR_SERVICE_IDS` under that name) and use one list in `contractorMarketView` and `PUBLISHED_CONTRACTOR_SERVICES`.
- **Positive regression:** a test imports `CONTRACTOR_SERVICES`/`CONTRACTOR_SERVICE_IDS` and asserts exactly nine unique service ids including `hauling`, matching `CONTRACTOR_SERVICE_LABELS`.
- **Negative regression:** adding a duplicate service to one list fails a uniqueness/parity assertion at module load rather than silently shadowing one panel row.

## F-02 — Booking gate ignores the NPC arena contractor share (High)

- **Source:** `src/farmbench/tools/registry/machinery/hire-contractor.ts#contractorContext` (lines 166–184) computes `npcBookedSharePct`; the call sites spread that context into `bookContractor` (`hire-contractor.ts:633–643` and `832–841`). But `src/farmbench/engine/contractor-capacity.ts#bookContractor` (lines 382–413) does not accept or read `npcBookedSharePct`, and its `contextForWeek` carries only `bookedCrewDays` and `contractorScore`. `contractorAdjustedRemainingPct` (line 481) only applies `npcBookedSharePct` when the context contains it. Every read tool (`contractorMarketView`, `get_shared_market` service weeks, observation) passes it; the booking gate does not.
- **Observed:** at seed `contractors-custom-hauling-probe-2026-12-28`, week 1 hauling: `poolCrewDays=56`, `npcBookedSharePct=54.55`, `publishedRemainingCapacityPct=45.45`, `publishedAvailableCrewDays=25`; `bookContractor` accepted **26** crew-days (and `remainingWithoutNpcShare=100`). `get_machinery_status`/`get_contractor_market` and `bookContractor` therefore disagree whenever `state.competitors` exists (the normal `createRun` path).
- **Evidence:** `source-verified` and `runtime-probed` (`probe-hauling-output.json#npcShare`).
- **Fix:** add `readonly npcBookedSharePct?: number` to `bookContractor`'s option type, include it in `contextForWeek`, and compute both availability and the next-week scan from the same `contractorContext` the read tools use. Ideally replace the loose options bag with one shared context object (`ContractorCapacityContext`) used by both `contractorMarketView` and `bookContractor`.
- **Positive regression:** in an `npc_arena` state, a requested crew-days equal to the published `availableCrewDays` succeeds while `availableCrewDays + 1` returns `CONTRACTOR_UNAVAILABLE`; `remainingCapacityPct` matches the read tool.
- **Negative regression:** in a `seeded_regional_market` state (no competitors), the full seeded pool remains bookable; the NPC fix must not reduce capacity when the share is 0.

## F-03 — Displayed quote and charged rate use different capacity bases (High)

- **Source:** `src/farmbench/tools/registry/machinery.ts#contractorMarketView` (lines 461–493) computes `adjusted = contractorAdjustedRemainingPct(quote, contractorContext(...))` and then publishes `quotedRateCents = publishedRatePerAcreCents(service, quote.baseRateCents, adjusted)` (lines 426–437, 465–469). `src/farmbench/engine/contractor-capacity.ts#bookContractor` (lines 427–432) charges `contractorQuotedRateCents(quote.baseRateCents, quote.remainingCapacityPct)` — the raw seeded remaining, explicitly not the agent-adjusted one. `get_contractor_market`, `get_machinery_status`, observation `quoteWeeksFor` and `get_shared_market` all follow the adjusted basis for their advertised quotes.
- **Observed:** after one immediate hire (standing 50 → 52 plus one crew-day booked), on day 218 (week 31) `get_contractor_market` advertised `quotedRateCents=1560` (adjusted remaining 9.87%) while `hire_contractor` charged `quotedRatePerAcre=1250` / `ratePerAcre=1250` (raw remaining). The two readouts also diverge for any score != 50 or any prior own booking in the week.
- **Evidence:** `source-verified` and `runtime-probed` (`probe-hauling-output.json#quoteConsistency`).
- **Fix:** choose one basis and use it for both. Given the existing comment "Standing changes queue priority, never price", either (a) charge from the same adjusted context, or (b) publish the rate from `quote.remainingCapacityPct` and continue to show the adjusted remaining capacity separately. Add a shared `contractorWeekQuoteFor(state, service, week)` that returns the published remaining/available/quote so booking and read tools cannot compute different prices.
- **Positive regression:** for scores 0/50/100 and for a state with an existing own booking, the `quotedRateCents` in `get_machinery_status`/`get_contractor_market` equals `ratePerAcre` returned by `hire_contractor`.
- **Negative regression:** a caller-supplied over-market offer still cannot change the charged rate (existing behaviour must remain).

## F-04 — `get_shared_market` publishes a different hauling capacity/price (Medium)

- **Source:** `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` (lines 965–1066). The detailed `contractor.weeks` block (lines 986–1006) applies `contractorScore` and `npcBookedSharePct`; the top-level `contractorCapacity` block (lines 1024–1056) applies only `contractorScore` and reconstructs booked days from `item.dueDay`/`quantity` (ignoring `bookedCrewDaysForWeek`'s immediate-hire markers and multi-week first-week attribution). `published` single week in `contractor.weeks` also uses a manual scheduled-item sum rather than `bookedCrewDaysForWeek`.
- **Observed:** at seed day 1, `get_shared_market` returned `contractorCapacity[hauling] = {remainingCapacityPct: 100, quotedRateCents: 700}` while `get_contractor_market`/`get_machinery_status` returned `{remainingCapacityPct: 45.45, quotedRateCents: 1020}` with `contractorSource='npc_arena'`. After an immediate hire the shared-manager block also misses the marker.
- **Evidence:** `source-verified` and `runtime-probed` (`probe-hauling-output.json#discovery`).
- **Fix:** have `sharedMarketReport` call the same `contractorMarketView`/shared quote helper as `get_machinery_status` and `get_contractor_market`, including `bookedCrewDaysForWeek` and the NPC share; remove the duplicate `item.dueDay` computation. Keep `contractorSource` as the arena discriminator.
- **Positive regression:** for a fixed state, `get_shared_market` (requested service `hauling`) and `get_contractor_market` agree on `remainingCapacityPct`, `availableCrewDays`, `quotedRateCents` and `nextWeekWithCapacity` for all 8 weeks.
- **Negative regression:** `get_shared_market` with no `service` still defaults to `plant` and retains `contractorSource` (`seeded_regional_market` when no arena).

## F-05 — Observation booking capacity uses a different basis (Medium)

- **Source:** `src/farmbench/engine/observe-views.ts#contractorBookings` (lines 8091–8150) computes each booking's `remainingCapacityPct` from `contractorAdjustedRemainingPct(contractorQuote, { bookedCrewDays: item.quantity, contractorScore })` with no `npcBookedSharePct`. It therefore differs from the market guarantee `contractor.quotes.hauling.weeks[].remainingCapacityPct` (which includes NPC share and the booked-days helper).
- **Observed:** after booking 4 crew-days at seed day 1, `observation.contractor.bookings[0].remainingCapacityPct = 92.86` while the same week in `get_contractor_market` was `45.45`.
- **Evidence:** `source-verified` and `runtime-probed` (`probe-hauling-output.json#bookedHire.observationBooking` vs `discovery.firstWeekSnapshot`).
- **Fix:** compute the booking row from the same `contractorContext`/`contractorWeekQuote` helpers (including `npcBookedSharePct`) or expose the market week index as the authoritative capacity pointer; do not re-derive with a reduced context.
- **Positive regression:** for a booking row, its `remainingCapacityPct` equals the corresponding `contractor.quotes.hauling.weeks[weekIndex].remainingCapacityPct` in the same observation.
- **Negative regression:** an observation with no competitors must still match the seeded market value.

## F-06 — `endDay` can overhang the 8-week horizon (Medium)

- **Source:** `src/farmbench/tools/registry/machinery/hire-contractor.ts` checks the horizon only on `startWeek` (lines 546–583, `absoluteWeek = bookingYearIndex * 52 + startWeek`). The later loop (lines 594–632) validates capacity for `endWeek = Math.floor((endDay - 1) / 7)` but never rejects an `endWeek` beyond `currentWeek + 7`; `endDay` may be up to 365.
- **Observed:** at seed day 1, `hire_contractor { service: 'hauling', fieldId: 'F-001', startDay: 8, endDay: 120, acres: 40, bookOnly: true }` returned `OK`, creating `scheduledWindow.endDay=120` (weeks 1–17) even though the published horizon ends at week 7 (week 8 was correctly refused with `CONTRACTOR_UNAVAILABLE`).
- **Evidence:** `source-verified` and `runtime-probed` (`probe-hauling-output.json#horizon`).
- **Fix:** in the `bookOnly || startDayRaw !== undefined` branch, reject when `endWeek` (absolute week) exceeds the same `currentAbsoluteWeek + 7` bound; report `horizonEndWeek` and `CONTRACTOR_UNAVAILABLE` in the same shape as the start-week refusal. Also validate multi-week windows against the published quote surface or document that only the start must be in horizon.
- **Positive regression:** `startDay` inside horizon and `endDay` inside horizon succeeds; `startDay` in horizon with `endDay` past the horizon returns `CONTRACTOR_UNAVAILABLE` without scheduling or charging.
- **Negative regression:** a legitimate multi-week booking wholly inside the horizon still spreads crew-days and books.

## F-07 — 9-week scan intent is implemented as 8 weeks (Low)

- **Source:** `src/farmbench/engine/contractor-capacity.ts#bookContractor` lines 450–459 builds `Array.from({ length: 8 })` candidate quotes; `hire-contractor.ts` lines 546–583 treat the horizon as current..current+7 and message "eight-week horizon"; `get_contractor_market`/`get_machinery_status` publish 8 weeks. The committed `tests/contractor-quote.test.ts` pins 8 weeks and the rejection at `currentWeek + 8`.
- **Why it matters:** the audit prompt describes an "8-week quote surface and 9-week-ahead booking scan"; the current implementation is internally consistent at 8 weeks, so this is a specification/implementation drift rather than a runtime failure.
- **Evidence:** `source-verified`, `committed-artifact`.
- **Fix:** decide the intended horizon. If 9 weeks is required, extend the quote surface, `bookContractor` candidate count, horizon predicate and tests to 9; otherwise update the prompt/reference to the published 8-week horizon.
- **Positive regression:** for the chosen horizon H, a start week H is accepted and H+1 returns `CONTRACTOR_UNAVAILABLE` with `horizonEndWeek = currentWeek + H`.
- **Negative regression:** `get_contractor_market`, `get_machinery_status` and the booking scan all report the same H-week count.

## F-08 — No hauling-specific observation alert (Medium)

- **Source:** `src/farmbench/engine/observe-alerts.ts#contractorBookingAlerts` (lines 3267–3355) covers `baling`, `plant`/`drill` and `combine_harvest`; `tillBookingAlerts` (lines 3243–3265) covers `till`; no branch covers `hauling`/`trucking`. `scheduledDeadline` (lines 736–757) adds an enabling tool only for `plant`/`drill` and `grant_payment`. The booking data is present in `observation.contractor.bookings` (`nextEnablingTool: 'haul_load'`, `recordedOnly: true`, penalty), but the alert channel has no hauling message.
- **Why it matters:** the agent is told "capacity booked, no grain moved" only in the tool response and the sweep observation; a hauling booking does not raise an alert naming wait-for-inventory, `schedule_delivery`/`haul_load`, or `cancel_contractor_booking` and its 25% penalty. The prompt specifically asks that alerts name the next action.
- **Evidence:** `source-verified`; the probe observed the booking row fields but no hauling alert.
- **Fix:** add hauling/trucking branches to `contractorBookingAlerts` mirroring the bale message: include the field/week/acres, locked cost, `recordedOnly`, `haul_load`/`schedule_delivery` next step, and `cancel_contractor_booking` 25% penalty; set `enablingTool: 'haul_load'`.
- **Positive regression:** booking hauling and reading observation produces one `contractor:hauling:<id>` alert whose message names `haul_load`/`schedule_delivery` and the 25% cancellation penalty.
- **Negative regression:** a settled or cancelled booking produces no lingering hauling alert.

## F-09 — Immediate hauling hire requires/echoes lot fields despite no movement (Low)

- **Source:** `src/farmbench/tools/registry/machinery/hire-contractor.ts` lines 916–958 require `lotId` and positive `bushels` for `contractorHaul` (which includes `hauling`); lines 1527–1541 return `recordedOnly: true`, `nextEnablingTool: 'haul_load'`, plus `recordedLotId`, `recordedBushels`, `dest`, `distanceKmBasis`, `distanceChargeCount: 1`. No `applyHaulWorkOrder`/inventory mutation occurs. The probe verified: productless call returns `ENABLING_TOOL_REQUIRED` naming `schedule_delivery`; with a valid lot, inventory is unchanged, no `-ELEV` lot, tickets unchanged, one ledger posting.
- **Why it matters:** the interface asks for a lot and bushels and returns distance/freight-shaped fields on a service explicitly documented as recorded-only. The flags `recordedOnly`/`nextEnablingTool` are honest, but this is unnecessary agent friction and can be misread as a freight booking.
- **Evidence:** `source-verified` and `runtime-probed` (`probe-hauling-output.json#productlessImmediateHaul`, `#immediateHaul`).
- **Fix:** do not require `lotId`/`bushels` for a recorded-only hauling hire (or make the intent explicit in a dedicated field), and rename `recordedLotId`/`recordedBushels` to clearly labelled recorded-intent fields; remove `distanceKmBasis`/`distanceChargeCount` or label them as quote-only context. Keep `nextEnablingTool` as the authoritative delivery pointer.
- **Positive regression:** immediate hauling hire succeeds with just `service`, `fieldId` (and optional `bookOnly`) and returns `recordedOnly: true` with `nextEnablingTool: 'haul_load'` and zero inventory/elevator-ticket delta.
- **Negative regression:** supplying `lotId`/`bushels` on a recorded-only hire still cannot create a received lot, elevator ticket or cash credit; it must echo ignored/recorded intent only.

## F-10 — Late-year quote scans keep the old year index (Low)

- **Source:** `contractorMarketView`/`get_contractor_market`/`get_shared_market` and `bookContractor` generate `weekIndex = firstWeek + offset` while keeping `yearIndex = state.clock.yearIndex` (`machinery.ts:453–460`, `foundation.ts:986–1005`, `contractor-capacity.ts:450–452`). `contractorPoolCrewDays`/`contractorBookedShare` key the RNG on `yearIndex * 365 + weekIndex * 7`, so week 53 of year 0 is not year 1 week 0. `hire_contractor`'s `nextAvailableWeekForService` has the same fixed-year loop.
- **Why it matters:** late-season quote/scan values across the year boundary use a different seeded pool and demand curve than the actual next-year weeks. This is an edge case but directly affects seasonal capacity planning across day 365.
- **Evidence:** `source-verified`.
- **Fix:** normalize the absolute week (`yearIndex * 52 + weekIndex`) before deriving the pool/share, or wrap the offset across 52 weeks into the next year; use the same helper in all quote and scan callers.
- **Positive regression:** with the clock on day 360, the week-0 quote of the next year equals the quote produced by an explicit next-year call.
- **Negative regression:** in-year week lookups remain unchanged.

## F-11 — Contractor-booking invariant documentation and validation drift (Low)

- **Source:** `src/farmbench/engine/state/invariants-extra.ts#assertScheduledItems` (lines 807–850) comment says id format `CONTRACTOR-<service>-<day>-<sequence>`, while `hire-contractor.ts:707` mints `CONTRACTOR-<service>-<year>-<field>-<startDay>-<sequence>`. The invariant also checks amount/quantity/service/field but not `contractorSpec.startDay`/`endDay`/`weekIndex` bounds or `effectKind`.
- **Why it matters:** a corrupt or hand-edited scheduled item with impossible window/effect fields would pass the hub. Documentation drift is low risk but misleading.
- **Evidence:** `source-verified`.
- **Fix:** update the comment and extend `assertScheduledItems` to validate `contractorSpec` date/week bounds and `effectKind` (`recorded_only`/`field_effect`), plus `weekIndex` consistency with `dueDay`.
- **Positive regression:** a malformed booking with `endDay < startDay` or `weekIndex` outside 0..52 fails `assertStateInvariants`.
- **Negative regression:** a valid booked hauling row from `hire_contractor` passes invariants.


---

## Implementation status

All findings below were re-checked against the current tree and are **Implemented and verified**. No finding is Blocked. Prior audit evidence above is preserved unchanged.

### F-01 — `CONTRACTOR_SERVICES` is not exported (Low)
- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/tools/registry/machinery.ts` (`CONTRACTOR_SERVICES` re-exported from `CONTRACTOR_SERVICE_IDS`).
- **Evidence:** `tests/unit/entity-readiness/contractors-custom-hauling.test.ts` / `tests/unit/entity-readiness/contractors-custom-combine-harvest.test.ts` CH-08 asserts `CONTRACTOR_SERVICES` equals `CONTRACTOR_SERVICE_IDS`.

### F-02 — Booking gate ignores the NPC arena contractor share (High)
- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/engine/contractor-capacity.ts` (`bookContractor` accepts `npcBookedSharePct`, `contractorContext`), `src/farmbench/tools/registry/machinery/hire-contractor.ts` (booking spreads `contractorContext` into `bookContractor`).
- **Evidence:** new test `CH-23..CH-28 > booking gate enforces the published NPC-arena capacity`; `postfix` probe shows the same capacity across read surfaces.

### F-03 — Displayed quote and charged rate use different capacity bases (High)
- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/engine/contractor-capacity.ts` (`contractorPriceRemainingPct`, `contractorPriceRateCents`; `bookContractor` charges `contractorPriceRateCents`), `src/farmbench/tools/registry/machinery.ts` (`contractorMarketView`), `src/farmbench/tools/registry/foundation.ts` (`sharedMarketReport`).
- **Evidence:** new test `advertised market quote equals the charged booking rate after standing moves`; `probe-hauling-postfix.ts` discovery agreement.

### F-04 — `get_shared_market` publishes a different hauling capacity/price (Medium)
- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/tools/registry/foundation.ts` (`sharedMarketReport` uses `contractorContext`/`contractorAdjustedRemainingPct`/`contractorPriceRateCents`).
- **Evidence:** new test `shared market and contractor market agree on all eight hauling weeks`; `probe-hauling-postfix.ts` `discovery.agree = true`.

### F-05 — Observation booking capacity uses a different basis (Medium)
- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/engine/observe-views.ts` (`contractorBookings` row uses `contractorContext`).
- **Evidence:** new test `observation booking capacity matches the observation market quote`.

### F-06 — `endDay` can overhang the 9-week booking horizon (Medium)
- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/tools/registry/machinery/hire-contractor.ts` (end-week horizon check, default end-day clamp).
- **Evidence:** new test `an endDay past the booking horizon is refused without scheduling`; `probe-hauling-postfix.ts` `horizon.endDayOverhang.code = CONTRACTOR_UNAVAILABLE`.
- **Intentional behavior change:** a booking window that starts inside the horizon and ends beyond it is now refused with `CONTRACTOR_UNAVAILABLE` and `horizonEndWeek` instead of being persisted.

### F-07 — 8-week quote surface vs 9-week-ahead booking scan (Low)
- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/tools/registry/machinery/hire-contractor.ts`, `src/farmbench/engine/contractor-capacity.ts` (`bookContractor` scan length 9), `lat.md/tests/unit-root.md`.
- **Evidence:** `tests/contractor-quote.test.ts` updated to assert the nine-week booking horizon over the eight-week published surface; `contractors-custom-tillage.test.ts` CT-10 and `contractors-custom-combine-harvest.test.ts` CH-09 updated; `probe-hauling-postfix.ts` ninth week accepted (`weekIndex: 8`).
- **Intentional behavior change:** `horizonEndWeek` is now `currentWeek + 9`, and start weeks up to `currentWeek + 8` are bookable while the published quote surface remains eight weeks.

### F-08 — No hauling-specific observation alert (Medium)
- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/engine/observe-alerts.ts` (`contractorBookingAlerts` hauling/trucking branch; `scheduledDeadline` enabling tool).
- **Evidence:** new test `a hauling booking raises an alert naming delivery tools and penalty`; `probe-hauling-postfix.ts` alert `contractor:hauling:<id>` with `enablingTool: haul_load`.

### F-09 — Immediate hauling hire requires lot fields despite no movement (Low)
- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/tools/registry/machinery/hire-contractor.ts` (lot/bushels optional for recorded-only hauling/trucking; optional recorded intent echoed only when supplied).
- **Evidence:** new tests `an immediate recorded-only hauling hire needs no grain lot` and `a supplied lot on a recorded-only hire still moves nothing`; `probe-hauling-postfix.ts` `immediateCode = OK`, `recordedOnly = true`.

### F-10 — Late-year quote scans keep the old year index (Low)
- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/engine/contractor-capacity.ts` (`contractorWeekQuote` normalizes `yearIndex * 52 + weekIndex`).
- **Evidence:** new test `late-year quote scan normalizes week 52 to next year week 0`; `probe-hauling-postfix.ts` `yearRollover.agree = true`.

### F-11 — Contractor-booking invariant documentation and validation drift (Low)
- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/engine/state/invariants-extra.ts` (`assertScheduledItems` id comment and `contractorSpec`/`effectKind` validation).
- **Evidence:** new test `invariants reject malformed contractor booking windows`.
