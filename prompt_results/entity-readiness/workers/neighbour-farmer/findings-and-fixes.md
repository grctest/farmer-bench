# Findings and fixes

Re-derived from current source on 2026-12-30 for `prompts/plan-prompt/workers-11-neighbour-farmer.md`. Evidence class: `source-verified` unless noted. No runtime probe was performed.

Resolved items from the prompt's post-remediation note (`communityTermsMultiplier` applied by `trade_with_neighbour`; named standing authorities; `TOWN_DONATION_MAX_DISTANCE_KM` bounding town donations) were **not** re-reported.

---

## NF-01 — High: no neighbour-notification step before spraying

- **Evidence:** `source-verified`. The only spray-time controls are the drift hold (`src/farmbench/tools/registry/field-work.ts:370`), the label buffer gate (`application-constraints.ts#bufferMet`) and the `spray_guard` chore cover (`task-assignments.ts:268`). `notifyPollinators` targets the farm's own apiary, not a neighbour. No community/beekeeping tool records a neighbour notification, and `neighbour-hansen` has no "notified" state.
- **Impact:** a "reliable notification" good-relation behaviour is unreachable; the neighbour only reacts after exposure.
- **Fix:** add a `notify_neighbour` action (e.g., in `src/farmbench/tools/registry/community.ts#communityToolEntries`, handler near `trade_with_neighbour`) writing a persisted `neighbourNotifications[]` window on `NeighbourState` and a `NeighbourNotificationNotice` read; have `neighbourIsDriftExposed`/`sprayDriftDecision` (`engine/community.ts`) and the spray call site (`engine/crop-interventions.ts` drift loop) honour a valid prior notification as a risk discount and record an honest notice when it is absent.
- **Regression (positive):** notify `neighbour-hansen` ≥1 tick before a corn spray; drift complaint probability and standing loss drop; `get_community` shows the notification.
- **Regression (negative):** spraying with no notification still yields the existing complaint path, and a notification with a wrong neighbour id or a stale window is refused.

## NF-02 — High: lend/borrow moves no machine capacity; borrow delivers no machine

- **Evidence:** `source-verified`. `share_equipment` (`tools/registry/community.ts:1195`) only sets `machine.onLoanTo` on lend and records a `CommunityEquipmentLoan`; `rg onLoanTo src/` shows no consumer outside the load/invariant/return paths. For `direction: 'borrow'` it requires the machine to exist in the **farm's own** fleet, charges a fee, and adds no neighbour machine, capacity or attachment. `borrow` semantics are broken (`lend` and `borrow` record the same machineId).
- **Impact:** the reciprocal lend/borrow mechanic is cosmetic; a lend gives free income without losing capacity; a borrow costs cash and returns nothing.
- **Fix:** in `share_equipment`, for `lend` remove the machine from work capacity (e.g., `scheduler/capacity.ts` should skip `machine.onLoanTo !== undefined` or subtract `onLoanTo` hours); for `borrow` accept a `neighbourMachineId` from a new catalog of lender machines, add a temporary `machinery.machines` entry (or explicit capacity credit) bound to `loan.machineId`, and remove it on `return_equipment`. Enforce uniqueness of open loans per machine for both directions.
- **Regression (positive):** lend a planter → it stops contributing field capacity until `return_equipment`; borrow a neighbour combine → an extra capacity unit appears in `get_machine_capacity`/scheduler and disappears on return.
- **Regression (negative):** borrowing a machine id already on loan to another neighbour, or lending an already-on-loan machine, is refused without cash moving.

## NF-03 — High: `neighbour-hansen` is not a classified counterparty

- **Evidence:** `source-verified`. `src/farmbench/engine/reputation.ts#COUNTERPARTY` has no neighbour key; `src/farmbench/engine/negotiation.ts#counterpartyKind` returns `unknown` for `neighbour-hansen` (only `npc-*` maps to `npc_farm`). `get_reputation`'s neighbour detail branch (`tools/registry/community.ts:450-470`) reports `counterpartyKind: counterpartyKindForNeighbour(neighbour)` — the *donation* classifier — so a farm shows `ineligible`.
- **Impact:** negotiation/relationship weight and any counterparty-kind dispatch treat the neighbour as unknown, and the audit surface reports a misleading class.
- **Fix:** add `counterpartyKind` branch `if (counterpartyId.startsWith('neighbour:')) return 'neighbour_farm'` (and/or add `COUNTERPARTY.neighbour` plus a neighbour prefix rule) in `engine/negotiation.ts`; in the `get_reputation` detail branch report `counterpartyKind` from `counterpartyKind(counterpartyId)` (or a dedicated neighbour classifier) instead of the donation class.
- **Regression (positive):** `get_reputation('neighbour:neighbour-hansen')` returns `counterpartyKind: 'neighbour_farm'`; a negotiation seeded from `neighbour-hansen` gets its relationship score from persisted standing.
- **Regression (negative):** `counterpartyKind('npc-hansen')` still returns `npc_farm`, and a farm-kind neighbour is still rejected by the donation outlet.

## NF-04 — High: no standing precondition or refusal on `trade_with_neighbour`

- **Evidence:** `source-verified`. `trade_with_neighbour` (`tools/registry/community.ts:910`) validates neighbour id, kind, product, quantity and funds/inventory, then prices from standing. It never branches on `communityStandingBand`; a `hostile` (0) neighbour completes the same trade at 0.95/1.05.
- **Impact:** "low-standing farmer faces worse terms or refusals" is false for refusals; worst-case relation is only a ±5% price.
- **Fix:** add a band gate in the handler, e.g. hostile refuses with `NEIGHBOUR_HOSTILE` (and `enablingTool: 'get_community'`, `respond_to_complaint`, or `donate`), strained restricts buy quantity or credit; keep the price multiplier band as-is. Derive the threshold from a named export so the band table and the gate cannot drift.
- **Regression (positive):** standing 10 (strained) trades with surcharge; standing 5 (hostile) returns `NEIGHBOUR_HOSTILE` with no cash/inventory change.
- **Regression (negative):** standing 50 (neutral) trade remains byte-identical to today; a refused hostile trade leaves state untouched.

## NF-05 — Medium: farm donations are refused

- **Evidence:** `source-verified`. `DONATION_COUNTERPARTY_KINDS = ['food_bank','town']`; `counterpartyKindForNeighbour` returns `ineligible` for `farm`, and `donationPreconditions` rejects with `INVALID_COUNTERPARTY` (`registry/community.ts:285-295`).
- **Impact:** donating to the neighbour (a documented "when appropriate" duty) is unreachable.
- **Fix:** add a bounded neighbour-gift outlet rather than widening the food-bank allowlist: e.g. a `gift_to_neighbour` argument path on `donate` with its own cap, no standing NAV credit, and no food-bank intake coupling; or extend `DONATION_COUNTERPARTY_KINDS` with `farm` and move the cap/standing formulas into a documented branch.
- **Regression (positive):** donating 100 bu of sound corn to `neighbour-hansen` removes the lot, posts `charity`, raises standing by the published cap, and books no NAV credit.
- **Regression (negative):** replayed `transferId` is refused; a held or residue-failed lot is refused; donation to a water body or coop remains refused.

## NF-06 — Medium: water setback gate is advisory only

- **Evidence:** `source-verified`. `waterSetbackGate` (`engine/community.ts:919`) is called only from `get_drift_risk` (`registry/community.ts:2007`); `spray_field` does not consult it.
- **Impact:** the setback violation is informational; no hard gate.
- **Fix:** call `waterSetbackGate` from the `spray_field` gate sequence in `tools/registry/field-work.ts` (matching the current `PRECONDITION_FAILED` style) or in `application-constraints.ts` label checks.
- **Regression (positive):** spraying a field whose `distanceToWaterM < 30` returns `WATER_SETBACK_VIOLATION` before state change.
- **Regression (negative):** a field ≥30 m from water is unaffected.

## NF-07 — High: `trade_with_neighbour` buy is an unlimited, uncapped input market bypass

- **Evidence:** `source-verified`. The `action === 'buy'` path finds any `catalog.products.products` entry, prices it `base_price × communityTermsMultiplier`, and adds a new lot with no supplier capacity, no availability, no season, no acreage/stock bound, no standing band gate, and no total cap. Every purchase posts to the `seed` expense account regardless of product category (`applyCashLedger(..., 'seed', 'debit')`).
- **Impact:** a 160-acre neighbour can supply unlimited seed/fertilizer/fuel/feed at catalog price, bypassing the input market's capacity and availability; the ledger misclassifies non-seed purchases.
- **Fix:** bound the buy (per-neighbour stock/cap tied to neighbour acres, or restrict to `category`-allowed goods and a daily ceiling derived from the neighbour's acreage); post to the product's correct expense/inventory account via the shared chart of accounts; require a band gate (NF-04).
- **Regression (positive):** a large buy beyond the neighbour's published cap is refused with a specific code and no lot is created.
- **Regression (negative):** a small buy of a permitted category succeeds and posts to the matching account.

## NF-08 — Medium: neighbour sales bypass shared elevator slots

- **Evidence:** `source-verified`. The bu-path sell in `trade_with_neighbour` calls `sellSpotLot` directly and never touches `state.scheduled` or `elevatorSlots`. `logistics.ts#competitorQueueBuForDay` and `schedule_delivery` are the only capacity gates.
- **Impact:** the player can clear unlimited bushels through the neighbour channel at `spot quote × standing mult` without a delivery booking, haul, queue time or elevator capacity, contrary to "shared elevator slots are contested".
- **Fix:** either model neighbour sales as local farm-gate sales at a published discount with a daily quantity cap, or route them through a shared receiving capacity gate (`receivingCapacityBu` + contender queue) so the two channels share one capacity authority.
- **Regression (positive):** a neighbour sale larger than the published local full is refused or routed through the slot check.
- **Regression (negative):** a small farm-gate sale still settles once and posts the same ledger entry.

## NF-09 — Medium: shared elevator competition with `npc-hansen` is a frozen constant

- **Evidence:** `source-verified`. `competitorElevatorQueueUnits` is a pure function of the catalog percentages (4,000 of 5,000/day, farm reserve 1,000). `advanceCompetitorArenaState` advances NAV/cash but never changes booked units, capacity or slot availability. `npc-hansen`'s crew/machines enter only `capacityBps` in `advanceCompetitorDayEconomics`.
- **Impact:** no fatigue, no booking-order effect, no standing effect; every day of the year has the same 1,000-bu farm ceiling, and the NPC "35% contractor capacity / 6 machines" is not a real capacity limit.
- **Fix:** drive `bookedUnits` from persisted NPC activity/harvest (or at least seasonal demand) and consume `labour_crew`/`machine_count` in a capacity calculation; let booking order and neighbour standing alter access (e.g., standing premium reserves earlier slots).
- **Regression (positive):** booking a slot earlier than a competitor captures the freed capacity; a low-standing farm loses the earliest slot.
- **Regression (negative):** a run that never books still sees the same base capacity.

## NF-10 — Medium: overdue equipment loans have no consequence and no alert

- **Evidence:** `source-verified`. `loan.dueDay` is only read by `return_equipment` when deciding whether to grant +5 standing (`registry/community.ts:1375`). No tick, night sweep or `observe-alerts` path reads `communityEquipmentLoans`.
- **Impact:** an unreturned machine carries no cost, no standing penalty, no alert, and remains usable (NF-02).
- **Fix:** add a Night sweep (e.g., in `engine/community.ts` + `finance/lifecycle-night.ts`) that detects overdue open loans, docks standing via the shared complaint/standing writer, and emits a `EQUIPMENT_LOAN_OVERDUE` notice with `enablingTool: 'return_equipment'`.
- **Regression (positive):** a loan past `dueDay` produces one alert and a standing dock; returning it clears the alert.
- **Regression (negative):** an in-term loan has no penalty or alert.

## NF-11 — Low: `get_community` omits `acres`, `cropId`, `lastInteractionDay`

- **Evidence:** `source-verified`. `communityReport` maps only id/name/kind/standing/pricedStanding/donatedPoints/band/complaints/distanceKm/bearing/sensitiveCrop/waterBody. The fields exist on `NeighbourState` and appear in `buildObservation` (`observe-views.ts:3115-3140`).
- **Fix:** add `acres`, `cropId` (when present) and `lastInteractionDay` to each `communityReport` neighbour row and its declared return type.
- **Regression (positive):** `get_community` identifies `neighbour-hansen` as 160 ac corn 0.8 km north.
- **Regression (negative):** an absent `cropId` is omitted rather than rendered as `undefined`.

## NF-12 — Low: provider schema drift on community tools

- **Evidence:** `source-verified`. `REQUIRED_TOOL_ARGS.get_reputation` requires `counterpartyId` although the handler supports a no-arg whole-graph read (`get_reputation` invoke); `respond_to_complaint` requires a `neighbourId`/`counterparty_id` alternative although the handler accepts `complaintId` alone and never reads `counterpartyId`; `trade_with_neighbour`'s fallback schema includes `lotId` which the handler never reads.
- **Fix:** drop `get_reputation` from `REQUIRED_TOOL_ARGS`; make `respond_to_complaint` require only a complaint/notice identifier (or relax the neighbour group) and add `counterpartyId` to its `stringArgAny` list if the alias stays; remove `lotId` from `trade_with_neighbour`'s `COMMUNITY_COUNTERPARTY_ARG_KEYS`.
- **Regression (positive):** `get_reputation({})` returns the whole graph through the provider schema; `respond_to_complaint({complaintId})` succeeds.
- **Regression (negative):** an unknown complaint id still returns `UNKNOWN_NOTICE`.

## NF-13 — Low: display identity collision and metadata-only NPC capacity

- **Evidence:** `source-verified`. `neighbour-hansen`, `npc-hansen` and `landlord-hansen` all carry "Hansen Family Farm" (name only in two; "Lessor" in the third). `npc-hansen` crew/machine/contractor figures are catalog metadata; only the percentage drives a capacity share, and `labour_crew`/`machine_count` drive a small NAV-return term.
- **Fix:** disambiguate display names (e.g., "Hansen Family Farm (neighbour)" vs "Hansen Family Farm (rival)") and expose the NPC's capacity basis in `get_competitors`; either wire crew/machines into a real capacity read or label them as roster metadata.
- **Regression (positive):** agent-facing rows are unambiguous; capacity basis is labelled.
- **Regression (negative):** catalog counts unchanged where they are only metadata.

## NF-14 — Low: farm drift exposure requires a matching crop

- **Evidence:** `source-verified`. `neighbourIsDriftExposed` returns `neighbour.kind === 'farm' && (sprayedCropId === undefined || neighbour.cropId === sprayedCropId)`, so spraying soybean beside a corn neighbour is never drift-exposed.
- **Fix:** treat an adjacent farm as drift-exposed for any crop on adjoining ground (retain crop match only as a sensitivity weight if desired).
- **Regression (positive):** spraying any crop within 1.5 km can raise a drift risk for `neighbour-hansen`.
- **Regression (negative):** a neighbour beyond 1.5 km is never exposed.

## NF-15 — Low: `file_complaint` has no evidence/cost gate; complaints do not escalate

- **Evidence:** `source-verified`. `file_complaint` requires only a valid neighbour id and complaint kind; any magnitude 0.5..1.5 is accepted, repeatable per day/record id, at no cost, and the `complaints` counter is never read by pricing, refusal or any consequence.
- **Fix:** require a state-derived evidence citation (e.g., an active drift exposure record or a notice) and a filing cost; scale consequences/terms by complaint history (e.g., a repeated-complaint band).
- **Regression (positive):** a drone complaint with no exposure evidence is refused; a third complaint in a season escalates terms beyond the first.
- **Regression (negative):** a complaint with real exposure evidence still docks standing once per record.

