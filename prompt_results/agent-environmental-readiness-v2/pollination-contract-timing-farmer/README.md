# Pollination-contract-timing farmer - environmental readiness audit (re-audit)

Lens: rental windows and actual crop flowering must align, or settlement
collapses to a booking fee. Fixed seed, one 365-day season, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No runtime probe, test, provider or
full-season run was executed in this re-audit; all conclusions are read from
`lat.md`, `README.md`, `src/` and the generated tool reference.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-offer-generation.md](02-offer-generation.md) |
| 3 | [03-acceptance.md](03-acceptance.md) |
| 4 | [04-timing-alignment.md](04-timing-alignment.md) |
| 5 | [05-settlement.md](05-settlement.md) |
| 6 | [06-booking-fee-fallback.md](06-booking-fee-fallback.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The core timing mechanics are real: offers are GDD-projected from sensitive
stands (with a nectar-season fallback), acceptance reserves colonies and the
invariant validates the persisted contract, settlement is flowering-gated, and
the 25% booking fallback is applied and once-keyed. The previous audit's
central claim - misalignment collapses settlement to the booking fee - holds.

It is not yet a clean timing game. Acceptance still relocates hives for free
(it now writes the seam directly, bypassing the paid/briefed hive-move path),
settlement demands the stand be flowering on the end day - which the offer's
own 70% GDD window makes unlikely - so a real overlap can still pay only the
booking fee. Fee modifiers come from a stale offer label and end-day weather
and are invisible at acceptance. A contract accepted for the next year books a
25% cash advance that a one-year run never settles or reverses.

Counts: 3 High, 12 Medium, 9 Low. Of the previous six findings: 0 resolved,
2 partially resolved (M1, L2), 4 still present (H1; old M3, now M2; L1; old M2,
now L9); 18 new.

## Key sources

`src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers`
(lines 59-208) and `#manageApiaryContracts` accept branch (lines 346-579);
`src/farmbench/engine/bees.ts#ApiaryPollinationContract` (364-399),
`#activePollinationContractColonyIds` (749-765),
`#rentedHivesForField` (803-829), `#createApiarySystem` settlement
(1559-1877);
`src/farmbench/engine/apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE`,
`#pollinationOfferKey`, `#pollinationSettlementOnceKey`;
`src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts`
(763-868); `src/farmbench/engine/phenology.ts#stageForGdd` (534-548),
`#stageForStandGdd` (650-675);
`src/farmbench/tools/registry/observability.ts` hive-need readout
(797-828); `lat.md/livestock.md#Apiary#Pollination booking-fee fallback`.
