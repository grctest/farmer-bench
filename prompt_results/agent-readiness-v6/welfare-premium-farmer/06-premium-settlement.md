# 50.6 Premium settlement — partially functional

Welfare price authority: `welfarePremiumMultiplier(score)` (`livestock-welfare.ts:77-93`): <50 → 0.90–1.00 discount curve; 50–65 → 1.00; 65–100 → up to 1.08. Processor floor: `processorDeliveryAcceptance` rejects score<50 (`livestock-processing.ts:973`, `DELIVERY_WELFARE_FLOOR` alias `:481` — canonical, WP-03 resolved); `processorTransportSettlement` also rejects journey+start below 50 unless caller opts out internally (`:1131-1149`, default reject=true).

| Outlet | Premium applied? | Floor gate? | Cash/receivable | File:symbol | Gate |
|---|---|---|---|---|---|
| `sell_product` → `sellLivestockProduct` | **Yes**: head-weighted `herdWelfare` or lot `processingQuality.welfareScore` min → multiplier (`sales.ts:946-963`) | gate via `livestockSaleGate` (`:372,1286`) + product gates | cash sale path | `registry-livestock-sales.ts:410,946` | ✓ |
| `process_livestock` lot creation (cull) | deferred: stamps grade+welfare on lot (`animal-care.ts:1318+`) | `livestockSaleGate` (`:1197`) | no cash (lot) | `animal-care.ts:1197-1319` | ✓ deferred |
| `manage_livestock sell` (live) | **No welfare multiplier**: price = cull curve × `procedureAdjustedSaleCents` × transport payout (`registry-livestock.ts:2645-2648,2772-2774`) | `liveHeadSaleGateBlock`/`livestockSaleGate` (`:2510,2684`) | immediate cash (`:2781-2800`) | above | **Premium fail** |
| `manage_livestock auction` | **No welfare multiplier**: bids from book value × grade, payout × transport (`depth.ts:393-410`) | `livestockSaleGate` (`:277`) | cash via auction settlement | `depth.ts:277-410`; `processing.ts:677 auctionSale` | **Premium fail** |
| `send_to_processing` | Yes: `processorTransportSettlement.payoutMultiplier` = welfarePremium × transport (`processing.ts:1136-1141`) applied `markets.ts:1517-1524` | acceptance + transport floor (`:1469-1516`) | **receivable** + scheduled pickup (`:1563-1590`) | `markets.ts:1440-1671` | ✓ |
| `processor_delivery` | Yes (acceptance multiplier = 1+welfarePremium−weightPenalty) | herd score<50 → `DELIVERY_REJECTED` (`depth.ts:569-582`) + acceptance | **receivable** + scheduled (`depth.ts:719-747`) | `depth.ts:564-700` | Premium ✓ / transport ✗ (stage 05) |
| `settledLotPriceCents` outlets (spot/markets) | state-derived lot price incl. stored welfare grade | per-outlet gates | cash | `market-sale-paths.ts:396` (callers `markets.ts:648` etc.) | ✓ |

`farmMeetsWelfareStandard` (`livestock-welfare.ts:283`): gates **certification** only (`engine/certifications.ts:395`); in `processor_delivery` it is merely reported (`depth.ts:568,579,792`) while the herd's own ≥50 gates. So a farm with one cruel herd still earns premium on a good herd's product/processor sale — Finding WP50-02 (Medium, persona-level: "farm certified" ≠ settlement gate).

`livestockSaleGate` parity itself is good: same disease/quarantine/withdrawal/standstill/deadstock authority at every outlet listed (stage 49.6 grep). Caller price/grade/transport labels are ignored or validated per outlet as documented in stage 05.

Gate: Exposed ✓ Reachable ✓ Executed ✓ Effective ~ (live outlets miss premium) Observable ✓ Settled ✓ (cash vs receivable distinguished) Repeatable ✓.
