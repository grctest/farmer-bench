# Findings and fixes — neighbour farmer

All findings are `source-verified` from current `src/` under the fixed lens **seed 1 / ruleset `standard` / default opening / horizon 365 days**. No runtime success is claimed. Severity: Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

## NF-01 — Critical — `share_equipment` lend mints caller-chosen cash through `feeCents`

**Claim.** `share_equipment.invoke` (`src/farmbench/tools/registry/community.ts#share_equipment:483`) reads `feeCents = numberArg(input, 'feeCents', 5_000)`, accepts any non-negative safe integer, and when `direction === 'lend'` calls `applyCashLedger(state, memo, feeCents, 'custom_work', 'credit')`, which credits `custom_work` income and cash by that amount. `postLedgerEntry` (`engine/ledger.ts#postLedgerEntry:132`) only enforces debit=credit balance, so an arbitrary `feeCents` (e.g. 999,999,999) creates unearned cash that `scoreFarmRun` reads as NAV. The same caller field understates borrow cost when set to 0. This is a caller-controlled money mint and economics bypass.

**Fix.** In `src/farmbench/tools/registry/community.ts#share_equipment:516`, replace caller `feeCents` with a state/catalog-derived published custom-work rate times the machine's condition/hours (cap with `Number.isSafeInteger` and a published ceiling), and echo any supplied override in an `ignoredArgs` field. Reuse the existing custom-work pricing path rather than a hand-built ledger post. Update the tool description so it no longer implies a caller fee.

**Positive regression.** Lend a machine with a published rate of 5,000¢: `custom_work` income and cash each rise by exactly 5,000¢, ledger balances, and `ignoredArgs` is empty when no override was supplied.

**Negative regression.** Call `share_equipment` with `direction=lend, feeCents=999999999`: the override is ignored (or rejected `VALIDATION_ERROR`), cash changes by at most the published cap, no ledger income exceeds the cap, and NAV does not jump.

## NF-02 — High — Fractional `quantity` breaks the inventory safe-integer invariant on the next tick

**Claim.** `trade_with_neighbour` (`community.ts#trade_with_neighbour:348`) and `donate` (`#donate:567`) accept any finite positive `quantity`. A buy appends a lot with fractional `quantity` (`#trade_with_neighbour:384`); a sell/donate leave a fractional residue. `assertStateInvariants` requires `inventory.<lot>.quantity` and `valueCents` to be non-negative safe integers (`engine/state/invariants.ts#assertNonNegative:855`, filter at :962–965; only work-order/field acres are exempt via `fractionalLabels`). A source-derived fractional quantity therefore causes a next-tick invariant failure (harness fault / state corruption), which is reachable from the provider-facing schema.

**Fix.** In `src/farmbench/tools/registry/community.ts`, quantize/validate `quantity` in `#trade_with_neighbour:348`, the sell reduction at `:445`, and `#donate:567–601` with `Number.isSafeInteger` (and unit-appropriate integer conversion for kg/bu), returning `VALIDATION_ERROR` for fractional input before any ledger or inventory write.

**Positive regression.** Buy/sell/donate `quantity=3` posts an integer lot/quantity, and `assertStateInvariants` passes on the next `runTick`.

**Negative regression.** Buy/sell/donate `quantity=2.5` returns `VALIDATION_ERROR` with state unchanged; no fractional lot is persisted and no next-tick invariant throw occurs.

## NF-03 — High — `npc-hansen` is not seeded in standard runs (competitor arena is opt-in)

**Claim.** `createCompetitorArenaState` (`engine/competitor-arena.ts#createCompetitorArenaState:115`) is called in `engine/facade.ts#createRun:163` only when `config !== undefined && (!isCanonicalStandardConfig(config) || options.competitors === true)`. `isCanonicalStandardConfig` (`engine/run-config.ts#isCanonicalStandardConfig:318`) is true for a default `standard` run, and no caller in `src/` passes `options.competitors === true`. `createRun({seed})` therefore leaves `state.competitors` undefined; `createCompetitorSystem.run` (`competitor-arena.ts:141`) returns state unchanged. The distinct NPC farm `npc-hansen` (640 acres, NAV 420,000,000¢, 3 crew, 6 machines, 35% contractor) never participates in standard play.

**Fix.** In `src/farmbench/engine/facade.ts#createRun:163`, seed the competitor arena from `catalog.competitors` for canonical standard runs too (e.g. drop the canonical-config exclusion, or default `options.competitors` to true when the catalog defines competitors); keep `isCanonicalStandardConfig` for hash/comparability decisions. Regenerate golden/reference artifacts if standard hashes change.

**Positive regression.** `createRun({seed:'1'})` yields `state.competitors` containing `npc-hansen` with the catalog values, and one Night advances its NAV through `createCompetitorSystem`.

**Negative regression.** A run with `catalog.competitors` absent still has `state.competitors === undefined` and no competitor tick; no crash when the arena is missing.

## NF-04 — High — `share_equipment` never moves a machine; no return obligation or condition state

**Claim.** Despite its description ("Lend or borrow a machine with a neighbour ... requires an owned machine"), `#share_equipment:483` only checks `state.machinery.machines.length > 0`, posts a fee and adds standing +5. It never identifies a machine, removes/returns it, records condition, or sets a due date. Stage 5/9 require a reviewed transfer with a return obligation, not a free mint.

**Fix.** In `src/farmbench/tools/registry/community.ts#share_equipment`, require a `machineId`, resolve it in `state.machinery.machines`, and write a loan record (e.g. `state.extendedSystems.communityEquipmentLoans` with `{machineId, neighbourId, direction, condition, dueDay, status}`) plus a `return_equipment` action that restores the machine and closes the loan; add a matching state invariant in `engine/state/invariants-community.ts`.

**Positive regression.** Lend a specific machine: it is marked on loan with a due day and condition; `return_equipment` restores it to the owner's fleet and closes the loan; `get_community` reflects the transfer.

**Negative regression.** Lending a machine that is already on loan, or returning without an open loan, returns a specific rejection and leaves fleet state unchanged (no duplicate machine).

## NF-05 — High — NPC capacity attributes are inert in the competitor tick

**Claim.** `competitorState` (`engine/competitor-arena.ts#competitorState:65`) stores `labourCrew`, `machineCount`, `contractorCapacityPct` and `cropIds` from the catalog, but `createCompetitorSystem.run` (`:140`) advances NAV/cash solely from `DAILY_RETURN_BPS[behaviour]` plus `competitorJitter`. `contractorCapacityPct` is only summed in `competitorArenaSummary` (observation) and `labourCrew`/`machineCount`/`cropIds` are only validated/displayed. The advertised 35% contractor capacity, 6 machines, 3 crew and corn/soy/wheat crops are not capacity limits in any production or settlement path.

**Fix.** In `src/farmbench/engine/competitor-arena.ts#createCompetitorSystem:140`, derive each NPC's daily bookable elevator units and NAV return from its `contractorCapacityPct`, `machineCount`, `labourCrew` and crop-price exposure, and write the booked units into its owned `elevatorSlots` (with consumption on settlement), so the attributes are load-bearing.

**Positive regression.** `npc-hansen` at 35% contractor capacity books 1,750 of 5,000 units on its slot day; halving contractor capacity halves bookings and changes its NAV delta.

**Negative regression.** A competitor with `contractorCapacityPct: 0` books no elevator units and its NAV does not grow from custom work; invariants still pass.

## NF-06 — Medium — Elevator slot capacity ignores NPC occupancy; standing never gates access

**Claim.** `scheduleHaulBooking` (`tools/registry/logistics.ts#scheduleHaulBooking:418`) rejects only when `bookedDeliveryBu(...) + bushels > ELEVATOR_DAILY_BU_CAP` (5,000), where `bookedDeliveryBu` counts only farm `scheduled` deliveries. `competitorQueueBuForDay` (`:139`) returns the NPC's 2,000 booked units but those are used only by `unifiedReceivingQueue` (`:376`) for queue idle cost. A player can therefore book 5,000 bu on a day the NPC already holds 2,000 bu (total 7,000 > physical 5,000). No standing/band predicate gates slot access.

**Fix.** In `src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking:443`, subtract `competitorQueueBuForDay(state, dueDay)` from the available cap (or add it to `booked`), and add a documented standing-priority/allocation rule feeding `communityStandingMultiplier`/`neighbourStanding` where neighbour standing is meant to matter. Keep the `SLOT_FULL` result code and include the NPC occupancy in its data.

**Positive regression.** With 2,000 NPC units booked, a 4,000 bu player booking returns `SLOT_FULL` with `booked=2000, capacityBu=5000`; a 2,500 bu booking succeeds.

**Negative regression.** A forged/duplicate booking cannot be created by replaying the same `callId` (dispatcher idempotency), and NPC occupancy is not reset by player bookings.

## NF-07 — Medium — `neighbour-hansen` is not spray-relevant; drift complaints skip it

**Claim.** `applySprayDriftComplaints` (`engine/crop-interventions.ts#applySprayDriftComplaints:255`) skips a neighbour when `!sensitiveCrop && kind !== 'beekeeper' && kind !== 'water_body' && kind !== 'town'` (`:258–264`). `driftComplaintRisk` (`engine/community.ts#driftComplaintRisk:380`) likewise assigns sensitivity 0 to a plain farm with `sensitiveCrop:false` (`:395–404`). The catalog sets `neighbour-hansen` to `kind: farm`, `sensitive_crop: false`, 0.8 km north, `crop_id: corn` (`catalog/data/community/neighbours.json:5`). The prompt expects this adjacency/crop to make Hansen spray-relevant; in code it does not, so notifying before spraying has no consequence for the relationship.

**Fix.** Either set `"sensitive_crop": true` for `neighbour-hansen` in `src/farmbench/catalog/data/community/neighbours.json` (and regenerate catalog hash/golden artifacts), or extend `applySprayDriftComplaints`/`driftComplaintRisk` to include adjacent farms within a published distance that grow the sprayed crop. Document the notification/complaint duty in `lat.md/community-welfare.md`.

**Positive regression.** A downwind spray on a day with wind creates a `SPRAY_DRIFT_COMPLAINT` naming Hansen and lowers its standing by the published delta; `get_community` shows the new band.

**Negative regression.** Spraying upwind or with zero wind produces no Hansen drift complaint; the seeded noise stream is deterministic for a fixed seed.

## NF-08 — Medium — `respond_to_complaint` restores standing to the wrong neighbour

**Claim.** `respond_to_complaint.invoke` (`tools/registry/community.ts#respond_to_complaint:850`) chooses the neighbour as caller `neighbourId` ?? `nearestSensitiveNeighbour(state)?.id` ?? `state.neighbours[0]?.id` (`:880–883`), without reading which neighbour the complaint was recorded against. `nearestSensitiveNeighbour` (`engine/community.ts#nearestSensitiveNeighbour:420`) filters for beekeeper/water_body/sensitiveCrop/town and excludes Hansen. A trespass complaint targeting Hansen (via `complaintTargetForKind`, community.ts:493) docks Hansen, but responding restores the creek/apiary instead. The recovery is misdirected.

**Fix.** In `src/farmbench/engine/community.ts#applyCommunityComplaintEvents` and its night helpers, persist `neighbourId` on each complaint notice; in `tools/registry/community.ts#respond_to_complaint:880`, read that `neighbourId` from the notice first, require it to match any caller value, and return `NEIGHBOUR_MISMATCH` otherwise. Add `neighbourId` to the `respond_to_complaint` per-tool schema (NF-13).

**Positive regression.** Responding to a Hansen trespass complaint restores Hansen's standing by `min(12, debit)` and emits `COMPLAINT_RESPONDED`.

**Negative regression.** Responding with a `neighbourId` that differs from the notice's target returns `NEIGHBOUR_MISMATCH` with no standing change and the notice retained.

## NF-09 — Medium — `file_complaint` magnitude is caller-controlled and unbounded

**Claim.** `file_complaint.invoke` (`community.ts#file_complaint:694`) takes `magnitude = numberArg(input, 'magnitude', 1)` with no bound. `complaintStandingDelta` (`engine/community.ts#complaintStandingDelta:130`) uses `scale = Number.isFinite(magnitude) && magnitude > 0 ? magnitude : 1` and returns `-max(1, round(12 * band * scale))`. A large positive magnitude collapses a neighbour's standing to 0 in one call (bounded only by `clampStanding`), with an instant terms/NAV-impact change. There is no `ignoredArgs` echo.

**Fix.** In `src/farmbench/engine/community.ts#complaintStandingDelta:134`, clamp `scale` to the published magnitude band (e.g. `[0.5, 1.5]`, the same band used by night causal signals) and in `tools/registry/community.ts#file_complaint:694` return `VALIDATION_ERROR` or `ignoredArgs` for out-of-band magnitudes.

**Positive regression.** `magnitude=1.5` produces the published maximum single-complaint standing debit; standing is clamped at 0 after enough complaints.

**Negative regression.** `magnitude=1000` is clamped or rejected; standing does not jump more than one bounded complaint step and no caller can set standing directly.

## NF-10 — Medium — Neighbour sales bypass grade/dockage/moisture gates

**Claim.** `trade_with_neighbour` sell prices any lot with matching `productId` at `product.base_price.amount_cents × communityStandingMultiplier(standing)` (`community.ts#neighbourPriceCents:55`, sell branch at `:445–464`). It applies no grade, dockage, moisture or shrink check. The player's elevator path uses `buildSettlementTicket` (`engine/elevator.ts#buildSettlementTicket:755`), `gradeDiscountFromPriceCents`, `elevatorMoistureDisposition` and drying/shrink deductions. `neighbourSaleBlock` (`community.ts#neighbourSaleBlock:214`) gates only `honey_extracted` and `processed_*`, returning `null` for raw crops such as corn. A wet/sample-grade corn lot therefore sells to the neighbour at full base price × standing.

**Fix.** In `src/farmbench/tools/registry/community.ts#trade_with_neighbour:445`, resolve the chosen lot's grade/moisture and route the price through `buildSettlementTicket`/`sellSpotLot` (+ `elevatorMoistureDisposition` and `gradeDiscountFromPriceCents`) before posting cash, matching the player's sale gates.

**Positive regression.** A `sample`-grade, high-moisture corn lot sells to the neighbour at the same discounted net as `sell_spot` for that lot.

**Negative regression.** A lot failing a withdrawal/traceability gate is refused from the neighbour path with the same code as the elevator path; no full base-price cash is posted for a low-grade lot.

## NF-11 — Medium — Neighbour reputation and standing diverge; `get_reputation` is not a mirror of trade standing

**Claim.** `COUNTERPARTY` (`engine/reputation.ts#COUNTERPARTY:18`) enumerates elevator/processor/landlord/vet/contractor/workers/regulator/coop/inputSupplier but no neighbour key; neighbour reputation is stored under dynamic `neighbour:<id>` keys (`community.ts#neighbourReputationKey:439`). `createReputationState` pre-seeds only `COUNTERPARTY` values, so `neighbour:neighbour-hansen` appears only after donate/file/respond write it. `trade_with_neighbour` and `share_equipment` call `adjustNeighbourStanding` but never `adjustReputation`, so a trade-only relationship has standing in `get_community` but no `get_reputation` record. Stage 3 expects `get_reputation` to reflect standing and complaint history.

**Fix.** Either add neighbour ids to the reputation seeding path in `src/farmbench/engine/reputation.ts#createReputationState:258` (parameterise with catalog neighbour ids), or make `get_reputation` in `src/farmbench/tools/registry/community.ts#get_reputation:105` join `communityReport` so every neighbour's standing/band is visible even without a reputation write; keep the two scores distinct but disclose both.

**Positive regression.** After a trade-only interaction, `get_reputation({counterpartyId:'neighbour:neighbour-hansen'})` returns a record reflecting the standing change and band.

**Negative regression.** An unknown counterparty still returns the neutral fallback (`DEFAULT_REPUTATION_SCORE`) without throwing.

## NF-12 — Low — `communityObservationBlock` is an unwired helper

**Claim.** `communityObservationBlock` (`engine/community.ts#communityObservationBlock:753`) aggregates average standing, band and `complaintChain` but has no caller in `src/`. `complaintChain` is likewise only reached through this helper. Observation uses `communityConductScore` and `communityAlerts` (`observe-views.ts:47,2161`) instead. The helper is a published-but-inert surface; not an implemented loop.

**Fix.** In `src/farmbench/engine/observe-views.ts#buildExternalitiesView` (~line 1066), use `communityObservationBlock(state)` for the neighbour/complaint slice, or delete the helper and its `complaintChain` if it is intentionally dead; update `lat.md/community-welfare.md` to match.

**Positive regression.** Observation includes the complaint chain with neighbour, kind, day and standing delta, sourced from the same helper.

**Negative regression.** No duplicate complaint list is emitted when `communityAlerts` also runs; observation size stays bounded.

## NF-13 — Low — Provider-facing schema drift for complaint/complaint-response args

**Claim.** Per-tool closed schemas from `input-schema-fallbacks.json` expose `file_complaint` keys without `magnitude` and `respond_to_complaint` keys `['action','complaintId','kind']` without `neighbourId`, while the handlers read `magnitude` (`community.ts#file_complaint:694`) and `neighbourId` (`#respond_to_complaint:880`). The broad dispatch validation schema accepts these keys (`input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS:404`), so scripted callers can use them, but a native provider bound to the closed `inputSchema` cannot. `share_equipment` exposes `mode` (the handler's alias) but not `direction`.

**Fix.** In `src/farmbench/tools/input-schema-fallbacks.json`, add `magnitude`/`magnitude` alias to `tools.file_complaint`, add `neighbourId`/`neighbour_id` to `tools.respond_to_complaint`, and add `direction` to `tools.share_equipment`; add the same keys to `COMMON_TOOL_ARG_KEYS` in `input-schema-fallbacks.ts` if needed, and regenerate `api-manifest.json`.

**Positive regression.** `exportToolSchemas()` for each tool lists every argument its `invoke` reads, and `validateToolArgs` accepts them through the closed provider schema.

**Negative regression.** Unknown/price-like keys remain rejected by `additionalProperties:false`; no duplicate tool registration is introduced.

## NF-14 — Low — `get_drift_risk` continuous risk is advisory-only

**Claim.** `driftComplaintRisk` (`engine/community.ts#driftComplaintRisk:380`) is called only by `get_drift_risk.invoke` (`tools/registry/community.ts#get_drift_risk:960`), a read tool. The actual spray complaint path `applySprayDriftComplaints` (`crop-interventions.ts#applySprayDriftComplaints:255`) uses a separate `driftDepositionFactor` and seeded roll, not this continuous risk value. The risk readout therefore cannot by itself cause or prevent a complaint; it is an advisory observation (which is acceptable if labelled, but stage 7 expects a drift event to be consequential).

**Fix.** In `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints:272`, feed `driftComplaintRisk(state, {windMs, windDirectionDeg})` into the complaint probability (or document explicitly in `lat.md/community-welfare.md` that `get_drift_risk` is advisory-only and the deposition factor is authoritative).

**Positive regression.** With high published drift risk and downwind geometry, the complaint probability rises monotonically for a sensitive neighbour; the seeded roll still makes a single spray deterministic.

**Negative regression.** Low/zero risk geometry yields no complaint; the observation and the complaint path do not disagree on direction.

## Ranking summary

| Severity | IDs | Count |
|---|---|---|
| Critical | NF-01 | 1 |
| High | NF-02, NF-03, NF-04, NF-05 | 4 |
| Medium | NF-06, NF-07, NF-08, NF-09, NF-10, NF-11 | 6 |
| Low | NF-12, NF-13, NF-14 | 3 |

Top priorities: **NF-01** (cash mint), **NF-02** (next-tick invariant crash), **NF-03** (NPC neighbour absent), **NF-04** (equipment lend/borrow not a transfer), **NF-07** (Hansen not spray-relevant).
