# Stage 2 — Best and worst relations and sale assignment

**Gate:** best relations = high standing, on-time delivery, conforming grain, early slots; worst = low standing, wet/docked grain, late delivery, lost slots. Standing must change the price/terms the buyer offers and a poor relationship must produce worse terms or refusals. The `neg-buyer-standard` profile must be selected for this counterparty and the sale tools must route to it.

**Assessment: Functional with one bypass** — standing and slots are priced and bounded; the negotiated sale route bypasses two quality/gate checks (ELEV-H1).

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| High standing → better price | `reputation.ts#reputationPriceMultiplier:103` (0.95–1.05), `#reputationTermsMultiplier:109` (0.9–1.1); `buyer-standing.ts#getBuyerStanding:153` blends reputation + delivery + regulator | source-verified |
| Low standing → worse terms / refusal | `buyer-standing.ts#buyerStandingBlock:222` → `BUYER_SUSPENDED` with `appeal_contract_default` / `get_market_standing`; `reputationBand` blacklisted band | source-verified |
| Late delivery penalized | `market-system.ts#DELIVERY_MISS_PENALTY_CENTS_PER_BU`; `buyer-standing.ts:179–186` derives miss penalty from persisted `delivery_miss:` funds; `settle_elevator` clears the marker after charging (logistics.ts:2043–2045) | source-verified |
| Wet/docked grain | `settle_elevator` `assertLotSaleable` → `ELEVATOR_REJECTED` (logistics.ts:1473–1483); shrink/drying/dockage lines (`:1664–1914`) | source-verified |
| Slot contention | `competitor-arena.ts#elevatorSlots:110–149`; `logistics.ts#competitorQueueBuForDay:283`; `SLOT_FULL`/`nextAvailableDay` (`:1365–1377`) | source-verified |
| `neg-buyer-standard` selected | `catalog/data/negotiation/profiles.json:19–33` (buyer, 4 rounds, 1.5%/1%, 20%, 10%, 5 days); `openNegotiationTool.invoke` resolves profile by id/kind and forces `counterpartyId = elevator-staff` (`advanced-systems.ts:392–452`) | committed-artifact + source-verified |
| Sale tools route to profile | `settle_negotiated_sale` uses session terms + band (`advanced-systems.ts:740–798`); `make_negotiation_offer` resolves profile from `session.counterpartyKind` (`:537–540`) | source-verified |
| **Bypass** | `settleNegotiatedSaleTool.invoke` omits `assertLotSaleable` and `lienSaleStatusForLot` while `settle_elevator` includes both | source-verified → **ELEV-H1** |
| Profile pairing leak | buyer profile can open with `subjectKind: input|lease` with no guard | source-verified → **ELEV-L4** |

## Complete trace

- **Public tool/action + schema:** `open_negotiation` (`schemaWithExtraArgs` with `reserve`; caller `fairPriceCents`/`relationshipScore`/`reserve` echoed in `ignoredArgs`), `make_negotiation_offer`, `get_negotiation_status`, `settle_negotiated_sale` (`priceCents` declared but ignored), `settle_elevator`, `get_elevator_matrix`.
- **Registration / availability predicate:** `negotiationToolEntries = advancedSystemsToolEntries.filter(domain==='negotiation')` (`advanced-systems.ts:3104`); phase `*` for negotiation reads/verbs, `M/A/E` for `settle_elevator`.
- **Handler:** as staged above; buyer opens force the staff id, read standing via `getBuyerStanding`, seed `seededReservationPriceCents` with relationship factor from `neg-buyer-standard`.
- **Engine mutation:** negotiation sessions persisted under `state.negotiation.sessions`; elevator settlement consumes the lot, posts cash/dockage/queue and records buyer reputation via `recordBuyerSale`.
- **Scheduler/Night caller:** `expireNegotiationSessions` (`negotiation.ts:700`) advances windows; `createCompetitorSystem` advances NPC slots.
- **Persisted state & invariants:** sessions carry hidden `reservationPriceCents`/`runSeed` but `publicNegotiationSessions` (`advanced-systems-negotiation.ts:13`) redacts them; elevator settlement replay key persisted in `state.elevator.settlements` and guarded by `assertStateInvariants`.
- **Observation/alert:** `negotiation_expiry` deadline with `get_negotiation_status` enabling tool (`observe-alerts.ts:802–817`); buyer staff standing in `get_reputation`; slots in `get_observation().sales.elevator`.
- **Ledger/NAV settlement:** negotiated sale posts via `sellSpotLot`; elevator sale posts via `sellSpotLot` + dockage/queue entries; both feed `scoreFarmRun` NAV.
- **Exact source symbols:** `reputationPriceMultiplier`, `reputationTermsMultiplier`, `getBuyerStanding`, `buyerStandingBlock`, `seededReservationPriceCents`, `negotiationRelationshipFactor`, `settleNegotiatedSaleTool`, `elevatorBuyerAlternatives`.

## Verdict

Best/worst relations are real and consequential for the elevator outlet: standing moves price/terms, misses and wet/docked grain reduce cash, and slots are contested. The negotiated outlet honours standing and the band but skips the severe-moisture and lien gates (ELEV-H1), and buyer-profile pairing is unguarded (ELEV-L4). Fixes and regressions: [findings-and-fixes.md#elev-h1--high](findings-and-fixes.md#elev-h1--high), [#elev-l4--low](findings-and-fixes.md#elev-l4--low).
