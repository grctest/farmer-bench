# 02 — Best and worst conditions, donation assignment

**Scope.** What makes a donation valid (sound, unsellable-grade, traceable,
food-safe, positive standing) vs. invalid (spoiled/contaminated, untraceable,
held, low standing, cash sale disguised as a donation), and whether the handler
reads lot quality and the neighbour record before accepting.

**Stage verdict: Partially functional** (source-verified).

## Best and worst conditions

| Case | Behaviour in source | Result |
|---|---|---|
| Sound, unsellable-grade lot (`grade: 'Sample'`), traceable, no hold, standing 50 | `resolveDonationLot` → `donationPreconditions` → safety gates → `commitDonation` (+8) | accepted (source-verified; FB-01 positive) |
| Residue-hold active | `lotGradeHoldQuarantineBlock` → `RESIDUE_HOLD_ACTIVE` | refused (but FB-H1 misclassifies at dispatcher) |
| Condemned/unsound grade | `UNSOUND_LOT_GRADES` → `UNSOUND_LOT` | refused |
| Quarantined lot | `lot.quarantined` → `UNSOUND_LOT` (`sample_lot`) | refused |
| No traceability | `traceabilityComplete` → `TRACEABILITY_INCOMPLETE` (`record_chain_audit`) | refused |
| Residue test fail | `lotConsumptionBlock` → `RESIDUE_HOLD_ACTIVE` | refused (FB-H1) |
| Pledged collateral | `lotSettlementGuard` → `SALE_REQUIRES_LIEN_RELEASE` | refused |
| Non-donating kind (farm/coop/water_body) | `DONATION_COUNTERPARTY_KINDS` allowlist → `INVALID_COUNTERPARTY` | refused |
| Town > 5 km | `TOWN_DONATION_MAX_DISTANCE_KM` → `INVALID_COUNTERPARTY` | refused (food bank has no distance cap; 3.1 km is accepted) |
| No `actingAs` / non-supervisor | `donationPreconditions` → `NO_AUTHORITY` | refused |
| DON / severe-moisture lot | `cropQualityRefusal` is not re-run here | **gap: FB-H2** |
| Reserved lot (haul / crop share) | `lotSettlementGuard` does not check reservations | **gap: FB-M2** |

## Trace

- Public tool: `donate` (order 87, domain `community`, phase `M/A/E`).
- Schema provider keys include `neighbour_id`, `recipient`, `product`,
  `product_id`, `lot_id`, `quantity`, `qty`, `amount_cents`, `amount`,
  `actingAs`, `operator`, `operatorId` (from
  `input-schema-fallbacks.ts` + `TOOL_ARG_ALIASES`).
- Handler: `src/farmbench/tools/registry/community.ts` `donate.invoke`.
- Validation: kind via `findNeighbour` + `donationPreconditions`
  (`DONATION_COUNTERPARTY_KINDS`), `quantity` safe-integer > 0, lot quantity
  sufficient, replay via `deriveDonationTransferId`, phase via
  `FOOD_BANK_INTAKE_PHASES`, capacity vs `remainingUnits`.
- Engine gates: `lotConsumptionBlock` then `neighbourSaleBlock` (honey/finished
  goods/apiary withdrawal, graded/finished-good expiry), then
  `lotSettlementGuard` (foodSafety false, graded/byproduct/lien).
- Mutation: quantity and proportional `valueCents` reduction, then
  `commitDonation` → `mirrorNeighbourStanding` (walking + reputation) and
  `extendedSystems.foodBank`.
- Scheduler/Night: `resetFoodBankIntake` in
  `src/farmbench/engine/finance/lifecycle-night.ts#communityComplaintsNight`.
- Persisted state: `FarmState.inventory`, `FarmState.neighbours[].standing`,
  `FarmState.reputation.counterparties['neighbour:neighbour-foodbank']`,
  `FarmState.extendedSystems.foodBank`.
- Observation: `buildObservation` → `externalities.neighbours[].donations`,
  `donationHistory`, `externalities.community.donationCount`.
- Ledger/NAV: no posting for product gift; inventory value removed.
- Invariants: `assertCommunity`, `assertFoodBankIntake`, `assertReputation`.

## Evidence matrix

| Claim | Class |
|---|---|
| The handler reads the lot (not caller labels) for safety | source-verified |
| Kind is derived from the neighbour record | source-verified |
| Allowed donation kinds are an allowlist (`food_bank`, `town`) | source-verified |
| Quantity must be a positive safe integer | source-verified |
| Rejections return the original `state` | source-verified |
| Quality refusal (DON/moisture) is not re-evaluated | source-verified (FB-H2) |
| Reservations are not checked | source-verified (FB-M2) |
| Product alias gap | source-verified (FB-M1) |

## Findings

- FB-H2 (crop-quality refusal missing).
- FB-M1 (product alias / lotId-only).
- FB-M2 (reserved lot).
- FB-M4 (explicit lotId does not verify product label).
- FB-L1 (phase lock code), FB-L2 (fruit/flower disposal OK).
