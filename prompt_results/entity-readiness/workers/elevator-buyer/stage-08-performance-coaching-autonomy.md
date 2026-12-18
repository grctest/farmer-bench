# Stage 8 — Performance, coaching and autonomy

**Gate:** the agent can see standing, slot availability, hours and a next enabling action (book a slot, dry the lot, regrade, renegotiate); consistent conforming deliveries improve standing and terms; the buyer's autonomy (accept, dock, reject, price) is simulated; a rejected lot does not silently recover into cash.

**Assessment: Functional.**

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Standing observable | `get_reputation.buyerStaff.score/band/priceMultiplier` (`community.ts:134–153`), `get_market_standing`; `settle_elevator` echoes `buyerReputationScore`, `buyerStanding`, `reputationTermsMultiplier` (`:2074–2086`) | source-verified |
| Slots/hours/next action observable | `get_observation().sales.elevator` with `deliverySlots`, `operatingHoursPerDay`, `enablingTool: get_elevator_slots`; `observe-alerts.ts` warns on full slots with `get_elevator_slots` and on queued hauls with `activate_work_order` | source-verified |
| Conforming deliveries improve standing | `recordBuyerSale` → `recordSaleReputation` moves the canonical `elevator` score; `getBuyerStanding` changes price/terms on later sales | source-verified |
| Buyer autonomy simulated | `elevatorMoistureDisposition` accept/dry/reject; `assertLotSaleable` rejection; `buyerStandingBlock` blacklist; `settledLotPriceCents` refusal; `inspectionDefectReveal` can downgrade; negotiation `submitNegotiationOffer` ACCEPTED/COUNTERED/REFUSED/EXPIRED/INVALID | source-verified |
| Rejected lot does not silently cash | all `settle_elevator` gate failures return the pre-call `state`; no `persistElevatorSettlement`, no `sellSpotLot`, no ledger post; `ELEVATOR_REJECTED` carries `manage_storage/dry_batch` | source-verified |
| Renegotiation recovery | `withdraw_negotiation` → `reopen_negotiation` for expired/refused/withdrawn sessions (`negotiation.ts:611–684`); out-of-band agreed price returns `VALIDATION_ERROR` with `enablingTool: reopen_negotiation` (`advanced-systems.ts:740–764`) | source-verified |

## Complete trace

- **Public tool/action + schema:** `get_reputation`, `get_observation`, `get_elevator_slots`, `get_elevator_matrix`, `get_negotiation_status`, `manage_storage` (dry), `open_negotiation`/`make_negotiation_offer`/`reopen_negotiation`, `settle_elevator`.
- **Registration / availability predicate:** reads `*`; mutation tools `M/A/E`; `manage_storage` gated by storage domain/state.
- **Handler:** standing/quality reads are pure projections; sale handler mutates standing only on a completed sale; negotiation session updates relationship score +2 per conceded round (`advanced-systems.ts:569–580`).
- **Engine mutation:** only successful sales move standing; no standing reset on rejection; a new `neg-buyer-standard` session re-seeds a hidden reservation price from run seed/session/day.
- **Scheduler/Night caller:** `expireNegotiationSessions` closes stale windows; `createCompetitorSystem` refreshes NPC slots; nightly storage shrink can change lot quality between offers.
- **Persisted state & invariants:** standing persisted in reputation/marketSalePaths seams; sessions persisted with `note: 'settled'` guard; invariants reject duplicate settlement ids.
- **Observation/alert:** full-slot, queued-haul, negotiation-expiry and wet-lot alerts name enabling tools; `get_negotiation_status` publishes `relationshipFactor`, `acceptedBand`, `expiresDay`, `maxRounds`.
- **Ledger/NAV settlement:** standing changes price, not NAV directly; cash effect only on successful sale.
- **Exact source symbols:** `recordBuyerSale`, `recordSaleReputation`, `getBuyerStanding`, `assertLotSaleable`, `elevatorMoistureDisposition`, `submitNegotiationOffer`, `reopenNegotiationSession`, `observe-alerts.ts` deadline builders.

## Verdict

The agent has the observations and recovery tools to act as a working elevator seller; conforming sales improve standing and the buyer's accept/dock/reject/price autonomy is simulated. No finding at this stage. (The out-of-band quality-gate bypass is ELEV-H1, tracked at stages 2/7.)
