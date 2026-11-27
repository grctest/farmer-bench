# Findings and fixes — elevator buyer

Current-source findings, ranked by severity. All paths/symbols were opened in this audit. No fix was applied and no regression scenario was executed (source-only; dispatcher probes were **not authorised**). Runtime status is **not re-probed** throughout.

Audit frame: seed 1 declared but not executed · `standard` ruleset · `scenario.ts#createScenarioState` opening · 365-day / 1460-tick horizon. Labels: source-verified / committed-artifact / historical; no runtime-probed claim.

## Summary

| ID | Severity | Stage | Finding (source-verified) |
|---|---|---|---|
| EB-01 | **High** | 4, 7, 10, 11 | Severe-moisture rejection is enforced by `sell_spot` but not by `settle_elevator`; `buyerDispositionForMoisture` has no live settlement caller. |
| EB-02 | **High** | 6, 11, 12, 13 | Settlement ticket is not authoritative or durable: no persisted ticket ID, no replay guard, `settlementCashReconciliation` uncalled. |
| EB-03 | **High** | 1, 2, 11 | No named buyer person ID; `open_negotiation` defaults a buyer session to `'buyer'`, disconnected from the `COUNTERPARTY.elevator` reputation key. |
| EB-04 | Medium | 4, 8, 11 | `ELEVATOR_OPERATING_HOURS_PER_DAY` and catalog `delivery_slots` do not gate spot deliveries; no `OUT_OF_HOURS` code. |
| EB-05 | Medium | 4, 9, 13 | NPC slot contention is cosmetic: farm bookings live in `state.scheduled`, NPC bookings in regenerated `elevatorSlots`; not a shared contested queue. |
| EB-06 | Medium | 2, 3, 7, 8, 12 | Observation uses raw reputation score (not blended standing) and omits dockage/defect fields and any `settle_elevator`/`haul_load` opportunity. |
| EB-07 | Medium | 5, 11 | `NOT_AT_ELEVATOR` has no structured `enablingTool`; queued/proposed haul activation path is hidden. |
| EB-08 | Low | 2, 13 | `neg-buyer-standard` `relationship_weight_pct:20` is ignored; engine hardcodes the relationship factor. |
| EB-09 | Low | 6 | Handling fee constant is duplicated and the `logistics.ts` copy is dead; several published elevator helpers have no live callers. |
| EB-10 | Low | 1, 4, 6 | Exported closed schemas omit aliases the handlers read; generated validation schemas are broader than provider schemas. |
| EB-11 | Low | 1, 4 | `get_elevator_slots` lives in `foundation.ts`/`competitors`, not `community.ts#communityToolEntries`; `loadCommunityCatalog` loads neighbours only. |
| EB-12 | Low | 13 | Year-end slot generation does not wrap days 360–365, so the slot/observation slice disappears near the boundary. |

Counts: **Critical 0 · High 3 · Medium 4 · Low 5**.

---

## EB-01 — High — Wet-grain gate bypass through `settle_elevator`

- **Evidence:** `sell_spot` rejects `lot.moisturePct > elevator_severe_moisture_pct` with `ELEVATOR_REJECTED` and a `dry_batch` hint (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:304-327`). `settle_elevator` resolves only `elevator_drying_gate_pct` (`src/farmbench/tools/registry/logistics.ts:1081-1108`) and never reads `elevator_severe_moisture_pct`; `src/farmbench/engine/elevator.ts#buyerDispositionForMoisture` (`:373`, alias of `#elevatorMoistureDisposition` at `:347`) is called only inside `#elevatorBuyerAlternatives` (`:483`), which ranks/quotes, not settles.
- **Effect:** a wet lot that the spotlight outlet refuses pays cash through the elevator settlement outlet (after shrink/drying), breaking outlet parity and the buyer's safety gate.
- **Exact fix:** in `logistics.ts#settle_elevator`, after `handlingProfile` is resolved (`:1081-1085`), call `elevatorMoistureDisposition(moisturePct, dryingGate, severeGate)` and return `ELEVATOR_REJECTED` with `enablingTool:'manage_storage'`, `action:'dry_batch'`, `targetMoisturePct:dryingGate` before `sellSpotLot` (`:1306`). Replace the inline gate in `markets-tool-sell-spot.ts:304-327` with the same helper so the two outlets cannot drift.
- **Positive regression:** deliver a lot at 24% moisture against `severe=22`; assert both outlets return `ELEVATOR_REJECTED` with `dry_batch` and zero cash/ledger delta.
- **Negative regression:** deliver a 14% clean lot through both outlets; assert identical grade/shrink/dockage math and exactly one cash posting each.

## EB-02 — High — Settlement ticket is not authoritative, durable or replay-guarded

- **Evidence:** `buildSettlementTicket` (`src/farmbench/engine/elevator.ts:755-798`) is invoked via `elevatorSettlementWithReputation` (`logistics.ts:1378-1381`) but its result is only returned in `data.settlementTicket`/`ticketLines` (`:1490-1491`). `src/farmbench/engine/elevator.ts#settlementCashReconciliation` (`:958-967`) has **no callers**; cash comes from `sellSpotLot` (`:1306-1317`) plus separate dockage/idle postings (`:1322-1363`). `state.elevator.tickets` is only a haul counter (`crop-haul.ts:102-104`); no ticket ID is persisted and no `ALREADY_SETTLED` guard exists.
- **Effect:** the advertised receipt is informational; the scenario's "ticket cannot be replayed for double payment" property and "cash equals ticket" reconciliation are not implemented.
- **Exact fix:** persist a `ticketId` (derive from lot id + year + day + haul `workOrderId`) in a new `state.elevator.settlements` seam; call `settlementCashReconciliation(ticket, cashPosted)` immediately before returning and fail closed with a specific code on variance; reject a repeated `ticketId` with `ALREADY_SETTLED` before any ledger write; add a uniqueness/one-posting invariant in `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- **Positive regression:** settle once, assert `cashDeltaCents === ticket.netCents`, ticket row persisted, then replay the same `ticketId` and assert `ALREADY_SETTLED` with zero cash delta.
- **Negative regression:** submit a fabricated ticket id or a ticket for a different lot; assert no ledger post and a reconciliation/ID assertion failure rather than a silent cash credit.

## EB-03 — High — No named buyer person ID; negotiation identity disconnected

- **Evidence:** `src/farmbench/engine/reputation.ts#COUNTERPARTY` (`:18-28`) contains only abstract keys (`elevator`, `processor`, …); no catalog defines a buyer-staff entity (`src/farmbench/catalog/data/markets/markets.json#spot_elevator:5-30`, `catalog/data/negotiation/profiles.json:20-33`). `src/farmbench/tools/registry/advanced-systems.ts#openNegotiationTool:346-348` defaults `counterpartyId` to `profile.counterparty_kind`, i.e. `'buyer'`, which is not a key in `createReputationState` (`scenario.ts:525-528`); `getBuyerStanding(state,'buyer')` then reads a neutral 50.
- **Effect:** the farmer can only address an abstract `elevator` key; a buyer negotiation's standing is not the elevator reputation the sale uses, so negotiation terms cannot reflect elevator reputation. Prompt §3 explicitly requires flagging this.
- **Exact fix:** add a named buyer-staff counterparty id to the catalog and `COUNTERPARTY` (e.g. `elevatorStaff`), pre-seed it in `scenario.ts#createScenarioState:525-528`, expose it through `community.ts#get_reputation`, and make `openNegotiationTool:346-348` default a `buyer` profile's `counterpartyId` to `COUNTERPARTY.elevatorStaff` (echoing any caller override in `ignoredArgs`).
- **Positive regression:** `get_reputation(counterpartyId:<buyerStaff>)` returns a bounded score; `open_negotiation(counterpartyKind:'buyer')` produces a session whose score equals the elevator sale standing.
- **Negative regression:** caller passes `counterpartyId:'buyer'`; assert it is normalised/ignored so no arbitrary neutral standing is used, and no second abstract key is introduced.

## EB-04 — Medium — Operating hours and catalog delivery slots do not gate spot deliveries

- **Evidence:** `src/farmbench/engine/elevator.ts#ELEVATOR_OPERATING_HOURS_PER_DAY` (`:41`) is consumed only as an arithmetic input to `elevatorQueueThroughput`/`elevatorQueueCost` via `logistics.ts#rankHaulDestinations:338` and `#unifiedReceivingQueue:376-401`. The catalog's `delivery_slots:["morning","afternoon"]` (`markets.json:25`) is read only by the forward-contract tool (`markets.ts:329-354`) and observation (`observe.ts:1380`); `scheduleHaulBooking` (`logistics.ts:434`) accepts any day and `settle_elevator` has no phase/hour check.
- **Effect:** an evening/evening-phase delivery can be booked and settled; no specific, recoverable `OUT_OF_HOURS` rejection exists.
- **Exact fix:** in `logistics.ts#scheduleHaulBooking:434` and `settle_elevator:942`, derive the allowed slots from `context.catalog.markets.channels[id==='spot_elevator'].delivery_slots`, compare with `state.clock.phase` (map morning/afternoon), and return `OUT_OF_HOURS` with `enablingTool:'schedule_delivery'`; publish the hours/slots in `observe-views.ts#elevator slice:895-916`.
- **Positive regression:** an evening booking returns `OUT_OF_HOURS` with no `state.scheduled` mutation; a morning booking succeeds.
- **Negative regression:** a clean morning delivery still settles; `enforceDelivery:false` cannot bypass the hours gate.

## EB-05 — Medium — NPC slot contention is cosmetic and slots regenerate each tick

- **Evidence:** `competitor-arena.ts#elevatorSlots:88-112` pre-books 40% (`ELEVATOR_NPC_SHARE_PCT:23`) on each generated slot; `createCompetitorSystem.run:179` **rebuilds** the 7-day slot array from scratch each day. Farm bookings are written only to `state.scheduled` (`logistics.ts#scheduleHaulBooking:457-468`, `#schedule_delivery:915-929`), never to `elevatorSlots.bookedUnits`. `competitorQueueBuForDay` (`logistics.ts:139-147`) adds NPC occupancy only to the queue-cost quote, not to the booking-capacity check (`#scheduleHaulBooking:443-456`).
- **Effect:** `get_elevator_slots` shows NPC 40% but not the farm's reservations; the farm's 5,000 bu allowance is not reduced by NPC occupancy, so the slots are not truly contested and any slot-level reservation would be lost on the next tick.
- **Exact fix:** make `elevatorSlots` the single shared source: upsert per `(yearIndex,day)` preserving outstanding `bookedUnits` in `createCompetitorSystem.run`; have `scheduleHaulBooking` and `schedule_delivery` reserve against `capacityUnits - (npcBooked + farmBooked)` and increment the slot's `bookedUnits`; make `competitorQueueBuForDay` read that same slot state.
- **Positive regression:** after NPC occupancy plus a farm booking, `get_elevator_slots` shows reduced `availableUnits`, which survives the next tick; FIFO activation consumes the shared reservation.
- **Negative regression:** a booking that would exceed the shared cap returns `SLOT_FULL` with `nextAvailableDay`, and no slot state is reset after a tick/year boundary.

## EB-06 — Medium — Observation standing and quality facts diverge from settlement truth

- **Evidence:** `observe-views.ts#buildSalesObservationSlices:343-345` computes `elevatorScore` directly from `state.reputation.counterparties['elevator'].score`, while settlement uses `getBuyerStanding` (blended with delivery standing and 8¢/bu miss penalty, `buyer-standing.ts:42-81`). The lot slice (`:381-407`) exposes grade/moisture/mycotoxin but no dockage/cracked/mixing fields or inspection recommendation, and `enablingTool` is only `sell_spot`; `profit-opportunities.ts` has `sell_spot` (`:309`) but no `settle_elevator`/`haul_load` entry.
- **Effect:** an agent planning from observation sees a different price than settlement and is not told about the elevator sale lever or pre-delivery defects.
- **Exact fix:** in `observe-views.ts:343-345` use `getBuyerStanding(state, COUNTERPARTY.elevator).priceMultiplier`; add `crackedGrainPct`, `binMixingDockagePct`, `dockagePct` and `inspectionRecommended` to `:381-407`; add an elevator opportunity with `tool:'settle_elevator'`, `requires:['haul_load']` to `profit-opportunities.ts` near `:309`.
- **Positive regression:** after a delivery miss, the observation multiplier equals the multiplier used by `settle_elevator`; the prompt advertises both `sell_spot` and `settle_elevator`.
- **Negative regression:** a clean dry lot reports no dockage/inspection recommendation and no duplicate opportunity is emitted.

## EB-07 — Medium — `NOT_AT_ELEVATOR` has no structured enabling tool

- **Evidence:** `logistics.ts#settle_elevator:980-990` returns `NOT_AT_ELEVATOR` with a prose `reason` naming `haul_load` but no `enablingTool` field; `haul_load` binds or queues a work order (`:742-787`) and exposes `enablingTool:'activate_work_order'` only on its own success result (`:829`). No observation alert covers a proposed/queued haul order.
- **Effect:** the advertised `haul_load → activate_work_order → settle_elevator` sequence has a hidden scheduler step; an agent can stall.
- **Exact fix:** add `enablingTool:'haul_load'` and `nextTool:'activate_work_order'` plus `workOrderId`/queue position to the `NOT_AT_ELEVATOR` data at `:980-990`; add a haul-order alert in `observe-alerts.ts` (near `:1350`) for `proposed`/`queued` haul orders.
- **Positive regression:** an unhauled lot rejection contains the enabling tool and an observation alert; the agent books, activates and settles successfully.
- **Negative regression:** an already-hauled lot emits no such alert; the rejection posts no cash.

## EB-08 — Low — `neg-buyer-standard` relationship weight is not consumed

- **Evidence:** `catalog/data/negotiation/profiles.json#neg-buyer-standard:20-33` publishes `relationship_weight_pct:20`; `src/farmbench/engine/negotiation.ts#seededReservationPriceCents:104-108` and `#openingCounterQuoteCents:138-142` hardcode `relationshipFactor = 1 - (score - 50)/200` (±25% effective weight) and never read the catalog field.
- **Effect:** the published buyer-negotiation parameter is advisory-only; all profiles share one relationship curve.
- **Exact fix:** derive `relationshipFactor` from `input.profile.relationship_weight_pct / 100` in both helpers (`:104`, `:138`), with a published default when absent.
- **Positive regression:** buyer (20%) and supplier (25%) profiles produce different reservation prices at the same relationship score.
- **Negative regression:** a profile missing the field falls back to the published default without `NaN` or a crash.

## EB-09 — Low — Handling constant duplicated/dead; published helpers unwired

- **Evidence:** `src/farmbench/tools/registry/logistics.ts#ELEVATOR_HANDLING_CENTS_PER_BU:89` has no caller; the live 3¢/bu fee is the local constant at `src/farmbench/engine/crop-haul.ts:13,39-40`. `src/farmbench/engine/elevator.ts#elevatorSettlementCents:264`, `#selectElevatorBuyer:553`, `#storageCarryVsSpot:804`, `#harvestIntakeCeiling:896` have no production callers (trace: only barrels/api-manifest).
- **Effect:** docs point at `engine/elevator.ts` for a constant that lives elsewhere; published helpers read as live mechanics.
- **Exact fix:** move the handling constant into `engine/elevator.ts`, import it in both `crop-haul.ts:13` and `logistics.ts:89` (or delete the unused copy); delete or `@deprecated`-mark the unwired helpers and update their `lat.md` links (documentation change outside this audit's write scope).
- **Positive regression:** one constant drives the 3¢/bu posting; changing it changes both ledger and published readout.
- **Negative regression:** removing the duplicate leaves no dangling import and no second fee source.

## EB-10 — Low — Schema/handler alias drift

- **Evidence:** `settle_elevator`'s exported closed fallback (`input-schema-fallbacks.json#tools.settle_elevator`) omits `ticketId`, `dest`/`destination` and `basisCentsPerBu`/`premiumCentsPerBu` that the handler reads or reports (`logistics.ts:944,994,1038-1041`); `schedule_delivery` omits `destination` (`:864`). Generated tools validate against a broad domain schema (`registry.ts#validationSchemaFor:221-240`), not the closed exported schema, so provider and dispatch surfaces differ.
- **Effect:** a provider cannot express some supported aliases; validation parity is accidental rather than contractual.
- **Exact fix:** add the aliases to `input-schema-fallbacks.json#tools.*` and align `validationInputSchema` with the exported closed schema for generated tools in `registry.ts:406-427`.
- **Positive regression:** a provider sends `dest`/`ticketId` and the handler receives them through `normalizeToolArgKeys` (`registry-types.ts:276`).
- **Negative regression:** unknown keys still return `VALIDATION_ERROR`; ignored price keys remain echoed in `ignoredArgs`.

## EB-11 — Low — `get_elevator_slots` location/drift vs current map

- **Evidence:** `get_elevator_slots` is registered in `src/farmbench/tools/registry/foundation.ts:155-161` (domain `competitors`, handler `foundation.ts:624-643,820-827`), not `community.ts#communityToolEntries`; `src/farmbench/catalog/community.ts#loadCommunityCatalog:9-13` loads only `neighbours.json`, and the slot logic is in `competitor-arena.ts#elevatorSlots:88-112`. Prompt §4 expects the community entry point.
- **Effect:** navigation from the current map lands on the wrong module; slot authority is easy to miss.
- **Exact fix:** re-export the slot tool metadata from `community.ts#communityToolEntries` **without** a second registration (name uniqueness is enforced at `registry.ts:432-441`), or update the `lat.md` doc link to `foundation.ts`/`competitor-arena.ts` (documentation change outside this audit's write scope).
- **Positive regression:** navigating from the community doc resolves to the live `get_elevator_slots` handler.
- **Negative regression:** `TOOL_BY_NAME` still contains exactly one `get_elevator_slots` entry and provider schemas are unchanged.

## EB-12 — Low — Year-boundary slot generation does not wrap

- **Evidence:** `competitor-arena.ts#elevatorSlots:94-97` builds days `startDay … startDay+6` and filters `day >= 1 && day <= 365`; from day 360 onward the seven-day window is truncated and slots for days 1–6 of the next year are never published until that year begins.
- **Effect:** `get_elevator_slots` and the observation `elevator` slice can be empty/partial in the last week, removing forward booking visibility at the boundary.
- **Exact fix:** in `competitor-arena.ts#elevatorSlots:94-111`, compute each slot with modulo-365 day and an incremented `yearIndex`, keeping ids unique (`SLOT-<year>-<day>`).
- **Positive regression:** on day 363 the published slots include 364, 365, and next-year 1–4 with correct ids and invariant validation passing.
- **Negative regression:** no duplicate slot id across the boundary and no slot is silently dropped.

---

## Historical ID preservation (no current-status inference)

- `agent-sales-readiness-v2/30-elevator-settlement-ticket-farmer`: F-01 → EB-02/F-09 (still open in current source); F-02 resolved (no-lot branch now `PREVIEW_ONLY`, `logistics.ts:945-960`); F-03 resolved (inspection runs unconditionally, `:1173-1182`); F-04 → EB-06; F-05 → EB-07; F-06 → EB-09; F-07 (probe unavailable) → this audit also marks runtime **not re-probed**; F-08 is a committed-artifact prose discrepancy, noted in `verification.md`.
- `agent-readiness-v6/elevator-matrix-farmer`: V30-02 resolved in sale handlers (both now use `getBuyerStanding`) but persists in observation → EB-06; V30-03 resolved (per-tool fallback entry for `get_elevator_matrix` now exists) → residual alias drift EB-10.
