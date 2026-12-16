# Pollination-contract-timing farmer - environmental readiness audit

Lens: rental windows and actual crop flowering must align or settlement
collapses to a booking fee. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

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

Offers are GDD-projected from real stands, acceptance tracks colonies, settlement
requires actual flowering overlap and pays the booking share otherwise, and the
invariant re-derives the fee. Weak points: acceptance relocates hives for free,
offer ids embed mutable GDD-derived days, and a no-stand fallback window can
generate offers with no crop. One High, three Medium, two Low.

## Key sources

`src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers`
(lines 178, 196), `#accept_contract` (lines 430-500);
`src/farmbench/engine/bees.ts#createApiarySystem` (settlement lines 1680-1820),
`#activePollinationContractColonyIds`; `src/farmbench/engine/apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE`;
`src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts`;
`src/farmbench/engine/phenology.ts#stageForGdd`;
`lat.md/livestock.md#Apiary#Pollination booking-fee fallback`.
