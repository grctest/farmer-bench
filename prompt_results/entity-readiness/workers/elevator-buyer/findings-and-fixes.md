# Findings and fixes

Re-derived from current source on 2026-12-30 for `prompts/plan-prompt/workers-14-elevator-buyer.md`. Evidence class: `source-verified` unless a checked-in test is cited (`committed-artifact`). No runtime probe.

Ranking: **Critical** (core-loop blocker / state corruption / harness crash / money mint), **High** (advertised capability dead / materially misleading / economically exploitable / major compliance gap), **Medium** (partial mechanic / hidden state / material agent friction), **Low** (localized schema/document/helper drift).

## ELEV-H1 — High — negotiated output sale bypasses the quality and lien gates

**Where:** `src/farmbench/tools/registry/advanced-systems.ts#settleNegotiatedSaleTool` (invoke), reached through `settle_negotiated_sale`.

**Reality (source-verified):** `settle_negotiated_sale` resolves the session and lot, checks the price band and the buyer blacklist, then calls `sellSpotLot(...)` directly. It never calls:
- `assertLotSaleable` (`src/farmbench/engine/elevator.ts`) — the shared severe-moisture + bushel-only gate;
- `lienSaleStatusForLot` (`src/farmbench/engine/lender.ts`) — the pledged-lot pay-off gate;
- `lotSettlementGuard` (`src/farmbench/tools/settlement-guard.ts`) — byproduct/food-safety/deadline outlet guard.

`settle_elevator` (`src/farmbench/tools/registry/logistics.ts`) and `sell_spot` (`.../markets-tool-sell-spot.ts`) both run these gates before pricing. `sellSpotLot` itself (`src/farmbench/engine/markets.ts`) enforces the graded shelf-life hold and reservations but not severe moisture, liens or food safety. So a negotiated "buyer" sale can move a 24 %-moisture lot, or a co-payee pledged lot, into cash at the agreed in-band price. The buyer is the same `elevator-staff` standing authority, so this is an elevator-buyer compliance hole, not a different counterparty's problem.

**Fix:** in `settleNegotiatedSaleTool` take the invocation `context`, and after the `lot`/`quantity` are resolved run the same three guards used by `settle_elevator` before `sellSpotLot`, returning the named codes:
- `const gate = assertLotSaleable(lot, context?.catalog?.grainHandling); if (gate) return { state, code: 'ELEVATOR_REJECTED', data: { lotId, ...gate } };`
- `const lien = lienSaleStatusForLot(state, lot.id); if (lien.saleBlocked) return { state, code: lien.code, data: { lotId, enablingTool: lien.enablingTool } };`
- `const block = lotSettlementGuard({ state, lots: [lot], foodSafety: false, graded: false, lien: false, consent: false }); if (block) return { state, code: block.code, data: { lotId, ...block } };`

**Positive regression:** accepted output session for a corn lot at 24 % moisture (severe gate 15 %) → `settle_negotiated_sale` returns `ELEVATOR_REJECTED` with `manage_storage/dry_batch`, cash and inventory unchanged.

**Negative regression:** accepted in-band session for a clean, unpledged corn lot at 14 % moisture → settles once, single cash/crop_sales posting, buyer standing increases.

## ELEV-M1 — Medium — no named buyer person entity exists in any catalog

**Where:** `src/farmbench/engine/reputation.ts#COUNTERPARTY.elevatorStaff`, `src/farmbench/catalog/data/markets/markets.json`, `src/farmbench/tools/registry/community.ts#buyerStaffView`.

**Reality (source-verified):** `elevator-staff` is a bare string id. `markets.json` sets `buyer_contact_id: "elevator-staff"` on four channels (`spot_elevator`, `florist_direct`, `flower_cull`, `oil_crush`); no catalog file defines a contact/person record with a name, role or per-channel identity. `buyerStaffView` synthesizes `name: "<channel.name> buyer contact"` (i.e. "Local elevator spot buyer contact"). Standing is seeded and readable under `elevator` and `elevator-staff`, and `buyerStandingKey` folds one into the other, but there is no concrete buyer staff entity to address.

**Fix:** add a contact record to the market catalog (e.g. `markets.contacts[]` with `id`, `name`, `role`, `channel_ids`, `provenance`) referenced by `buyer_contact_id`, and have `buyerStaffView` read `name`/`role` from that catalog row instead of synthesizing it. Give distinct channels distinct contacts (or an explicit shared-contact rationale in provenance).

**Positive regression:** `get_reputation`/`get_community` expose a buyer contact with a catalog `name` and `role`, and the same id resolves the `elevator` standing key.

**Negative regression:** an unknown `buyer_contact_id` yields no fabricated name (returns null or a named `UNKNOWN_CONTACT` code) rather than a synthesized label.

## ELEV-M2 — Medium — matrix preview prints a moisture discount settlement never charges

**Where:** `src/farmbench/tools/registry/logistics.ts#getElevatorMatrix`, `src/farmbench/engine/elevator.ts#elevatorBuyerAlternatives` / `ElevatorBuyerOffer.discountCents`.

**Reality (source-verified):** `elevatorBuyerAlternatives` computes `discountCents = quantityBu * excessPoints * moistureDiscountCentsPerPoint` and deliberately does **not** deduct it from `netRevenueCents` (comment: "the settlement path never charges it"). `getElevatorMatrix` then builds a preview ticket with `gradeDiscountCents: chosen.discountCents`, so the JSON prints a `grade_discount` line for a moisture discount that `settle_elevator` never charges (settlement charges the canonical grade haircut instead). The preview receipt (`ticketLines`) therefore disagrees with the recorded settlement receipt.

**Fix:** drop `gradeDiscountCents: chosen.discountCents` from the preview `buildSettlementTicket` call (or add a dedicated labelled `moisture_discount` field to `SettlementTicketInput` and reconcile only if the settlement path adopts it). Keep `settlementCents` equal to `realized.netRevenueCents`.

**Positive regression:** `get_elevator_matrix` on a wet corn lot prints no deductible moisture/grade line and `settlementCents` equals the net cash settlement of the same lot.

**Negative regression:** a No. 2–grade lot still shows the canonical grade haircut line and it matches `settle_elevator`'s recorded `gradeDiscountCents`.

## ELEV-M3 — Medium — `neg-buyer-standard` negotiation terms only partially published

**Where:** `src/farmbench/catalog/data/negotiation/profiles.json`, `src/farmbench/tools/registry/advanced-systems-negotiation.ts#publicNegotiationSessions`, `src/farmbench/tools/registry/advanced-systems.ts#get_negotiation_status`.

**Reality (source-verified):** `publicNegotiationSessions` publishes `maxRounds` (4), `expiresYearIndex/expiresDay` (5-day expiry), `relationshipScore`, `relationshipFactor` (derived from weight 20) and `acceptedBand`. It does **not** publish `initial_concession_pct` (1.5), `per_round_concession_pct` (1), `relationship_weight_pct` (20) or `reservation_spread_pct` (10). Those values live only inside `src/farmbench/engine/negotiation.ts` reads of the catalog profile; the agent cannot observe the concession schedule or reservation spread. (5-day expiry and 4-round cap are visible and recoverable via `reopen_negotiation`.)

**Fix:** persist or echo the active profile terms on each session and return them from `publicNegotiationSessions` (e.g. `profileTerms: { maxRounds, initialConcessionPct, perRoundConcessionPct, relationshipWeightPct, reservationSpreadPct, expiryDays }`), keeping reservation *price* hidden.

**Positive regression:** `get_negotiation_status` returns the five `neg-buyer-standard` terms for a buyer session.

**Negative regression:** the hidden reservation price is still absent from the session payload.

## ELEV-L1 — Low — `get_elevator_slots` day filter is unreachable through dispatch

**Where:** `src/farmbench/tools/registry/foundation.ts#get_elevator_slots`, `invokeE2` (`elevatorSlotReport(state, day)`), `src/farmbench/tools/registry.ts#readToolArgKeys`.

**Reality (source-verified):** the handler reads `input['day'] ?? input['dayIndex']`, but the tool entry has no `inputSchema` and the generated read-tool schema keeps only `READ_ARG_ALLOWLIST` keys plus descriptions/id-suffixed keys. `day`/`dayIndex` are not on the allowlist or in the description, so the provider schema omits them and dispatch validation (`additionalProperties: false`) rejects them. The agent can only see the current rolling 7-day window from the observation slice.

**Fix:** add an explicit `inputSchema` for `get_elevator_slots` declaring `day` (integer 1..365), or add the filter to the read-tool allowlist for this tool; keep validation aligned.

**Positive regression:** `get_elevator_slots` with `day: 363` returns that day's slot(s).

**Negative regression:** `day: 400` is rejected by validation with no state change.

## ELEV-L2 — Low — `counterpartyKind('spot_elevator')` is `unknown`

**Where:** `src/farmbench/engine/negotiation.ts#counterpartyKind`.

**Reality (source-verified):** `counterpartyKind` maps `elevator`, `elevator-staff`, `processor`, `feed_mill`, `food_hub`, `direct_csa` to `buyer` but omits the channel id `spot_elevator`, which is a first-class buyer id (`SPOT_ELEVATOR_CHANNEL_ID`, `receiving.json`, haul ranking). Calling `counterpartyKind('spot_elevator')` returns `unknown`.

**Fix:** include `SPOT_ELEVATOR_CHANNEL_ID` (or `COUNTERPARTY.elevator` alias constant) in the buyer branch of `counterpartyKind`.

**Positive regression:** `counterpartyKind('spot_elevator') === 'buyer'`.

**Negative regression:** `counterpartyKind('npc-other')` still returns `npc_farm`.

## ELEV-L3 — Low — `buyerDispositionForMoisture` is a dead alias

**Where:** `src/farmbench/engine/elevator.ts#buyerDispositionForMoisture` (alias of `elevatorMoistureDisposition`).

**Reality (source-verified):** the alias is exported and appears in the public engine barrel/`api-manifest.json`, but the live settlement and spot handlers call `elevatorMoistureDisposition` directly (`src/farmbench/tools/registry/logistics.ts`, `.../markets-tool-sell-spot.ts`). A helper/constant with no live caller is not the implemented loop, though behaviour is identical (same function object).

**Fix:** either repoint the live gates at `buyerDispositionForMoisture` so the audited symbol is the live one, or annotate it as a pure alias in the doc.

**Positive regression:** `buyerDispositionForMoisture(24, 15.5, 15) === 'reject'`.

**Negative regression:** edge values 15.0/15.5 classify `accept`/`dry` identically in both names.

## ELEV-L4 — Low — `negotiationToolEntries` has no internal consumer

**Where:** `src/farmbench/tools/registry/advanced-systems.ts#negotiationToolEntries`.

**Reality (source-verified):** `negotiationToolEntries` is a filtered projection of `advancedSystemsToolEntries` used only as an export (the registry consumes `advancedSystemsToolEntries`). No runtime behaviour difference, but the cited symbol is not on the live path.

**Fix:** annotate as a public projection or have the registry consume it directly.

**Positive regression:** the filtered list contains `open_negotiation`, `make_negotiation_offer`, `settle_negotiated_sale`.

**Negative regression:** each name in `negotiationToolEntries` resolves via `TOOL_BY_NAME` alone (no duplicate registration).

## ELEV-L5 — Low — settlement ticket `handling_fee` line has no live producer

**Where:** `src/farmbench/engine/elevator.ts#buildSettlementTicket` (`handlingCents`), `src/farmbench/engine/crop-haul.ts#haulHandlingFeeCents`, `src/farmbench/tools/registry/logistics.ts#settle_elevator`.

**Reality (source-verified):** `ELEVATOR_HANDLING_CENTS_PER_BU` is applied once, at haul work-order completion (`applyHaulWorkOrder` → `haulHandlingFeeCents` → `postLedgerEntry(storage debit / cash credit)`). No live `buildSettlementTicket` caller passes `handlingCents`, so the receipt's `handling_fee` line is always empty and the receipt net cannot be reconciled to the total elevator cost (which includes the haul fee). This is consistent with the doc's "haul completion posting", but the ticket advertises a line the settlement never emits.

**Fix:** either (a) pass the haul fee into the settlement ticket when the lot was hauled (so the receipt shows total cost), or (b) document on the ticket output that handling is posted by the haul, not the receipt.

**Positive regression:** a `haul_load` + settle cycle shows handling once in `storage` and once in `cash`, and the receipt documents the same number or states the separation.

**Negative regression:** a lot that is already at the elevator (no haul) is not charged handling twice.

## Re-verified resolved items (not open)

- `COUNTERPARTY.elevator`/`elevator-staff` seeded through `Object.values(COUNTERPARTY)` (source-verified).
- `recordSaleReputation` and `getBuyerStanding` materialise buyer standing on the observation path (source-verified).
- `assertStateInvariants` rejects duplicate elevator settlement ticket ids (source-verified).
- `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`, `regulatorStandingView`, `workWindowGateForOrder` present (source-verified).

## Suggested follow-ups

1. Add an end-to-end fixed-seed dispatcher probe: `get_elevator_slots` → `schedule_delivery` → `haul_load` → `settle_elevator` → second `settle_elevator` (expect `ALREADY_SETTLED`) → `get_reputation`.
2. Run the committed `tests/unit/entity-readiness/workers-elevator-buyer.test.ts` (EB-01..EB-12) as a baseline.
3. Add positive/negative regression tests for ELEV-H1 and ELEV-M2.
