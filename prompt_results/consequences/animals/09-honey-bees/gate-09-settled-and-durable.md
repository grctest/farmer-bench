# Gate 9 — Settled and durable

**Verdict: pass (source-verified).**

| Event | Ledger legs | Once-key / guard | Source |
|---|---|---|---|
| Colony establish | apiary debit / cash credit | high-water id | bees actions; `apiary-gates.ts` |
| Feed / treatment / water / move | expense (feed/veterinary/labor) debit; inventory or cash credit | supply consumption + chore phase stamp | bees actions |
| Pollination deposit | cash/receivable leg | `pollinationDepositOnceKey` | `apiary-booking-fee.ts#pollinationDepositOnceKey` |
| Deposit refund on loss | reversal | `pollinationDepositRefundOnceKey` | `apiary-booking-fee.ts#pollinationDepositRefundOnceKey` |
| Pollination settlement | fee leg with booking share 0.25 when no colonies delivered | `pollinationSettlementOnceKey` | `apiary-booking-fee.ts#pollinationSettlementOnceKey` |
| Honey harvest | inventory asset, labor expense | once per apiary day (`lastHoneyHarvest*`) | `registry-apiary-harvest.ts` |
| Honey sale | cash debit / sales credit; book-value exit | lot quantity | `registry-livestock-sales.ts#sellLivestockProduct` |
| Hive sale | cash debit / apiary credit | colony removal once | `bees.ts#sellHiveColony` |
| Colony disposal | losses debit / apiary credit | colony removal once | `bees.ts#disposeColony` |
| Winter loss | loss posting once per colony-year | `winterLossAppliedYearIndex` | `bees-winter-storage.ts`; `bees.ts` |
| Oversupply/carry-over | discount to price; storage cost | market surplus | `bees.ts#resolveHoneyOversupply` |

Durability: ledger once-keys are derived from the weather-independent contract identity, so replay cannot double-pay the deposit, refund or settlement; harvest is once per day; high-water ids persist. Evidence class: source-verified; replay not executed.
