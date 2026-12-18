# Gate 7 - Recoverable at real cost

Scope: re-cut/re-lift, cure, cool, sort/cull, repair with parts, custom hire and
replacement must be reachable, bounded, charged once, and must not restore full
value for free.

## Recovery ledger

| Recovery | Reachable? | Cost / bound | Once-only guard | Source symbol |
|---|---|---|---|---|
| Repair machine | yes | dealer/yard quote from resale basis + express 1.5x; downtime 1-4+ days | `repairCompletionKey`, `applyIdempotentRepair` | `machinery.ts:1042/2553/2588`, `machinery-repair.ts:57` |
| Shop parts + repair job | yes | catalog parts 800-5,500c with 1-5 day lead; 4 bay hours per job; 16 bay hours/day | `completeRepairJob` -> same `repairMachine` | `shop.ts:23/179/308/426`, `manage_shop` (`registry/shop.ts:27`) |
| Scheduled maintenance | yes | condition-gain quote floored at NAV uplift | Night service posting | `machineMaintenanceCostCents` (`machinery.ts:253`), `machinery-system.ts:2680+` |
| Custom hire cover | tool yes; quoted replacement window **no public caller** | contractor pool crew-days; 8,500c/day quote | booking record | `hire_contractor` (`registry/machinery/hire-contractor.ts:202`); `customHireWindowQuoteView` (`shop.ts:674`) has no tool |
| Replacement machine | yes, with gates | full purchase price, tier certification, 35/42/7-day lead, planting/lifting window guards; used = 0 lead at ~52.5% | `duplicateEquipmentAcquisition` (`machinery.ts:593`) | `buy_machine` (`machinery.ts:831`) |
| Protect clamp | yes | 1,200c once; storability +0.1 to 0.95 cap; sets `protected` | refuses an already-protected clamp | `protectClampPaid` (`storage.ts:281-376`), `protectClampLot` (`crop-quality.ts:2557`) |
| Hold flowers (cool) | yes | cooler build 400,000c + 24 owner hours; Night energy 900c/day + handling 200c/day | capacity gate | `storage.ts:1758`, `infrastructure-assets.ts:370-380`, `postFlowerCoolerOperatingCost` (`market-system.ts:551`) |
| Re-cut / re-lift | **no** | Harvest clears the stand (final cut) or resets it for the next cut window; there is no re-lift of a lifted crop | stand reset at `crop-completion.ts:1614-1643` | `applyHarvestCompletion`/`applyFlowerHarvestCompletion` |
| Cure (potato) | **no process** | `curingDays` is only a stamp used to default clamp hold days | n/a | F-08-06, `storage.ts:2943-2945` |
| Sort / cull roots | **no dedicated tool** | Grade settles at the outlet; refused lots exit through shared disposal | `refusedLotDisposal` once key | `market-sale-paths.ts:242`, `market-channels.ts:209` |
| Cull / dispose flowers | yes | 25c/bunch disposal; cull channel pays -60% | once-keyed disposal | `disposeFlowerLot` (`flower-enterprise.ts:680`), `FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH` (`:49`) |
| Florist demand settlement | yes | market quote x grade; annual headroom | settlement key per day/crop | `settleFloristDemand` (`flower-enterprise.ts:470`) |

## Anti-mint checks

- `repairMachine` recomputes resale from the stable full-condition basis, so a
  repair on a low-condition machine cannot compound NAV
  (`machinery.ts:466-475`, `withRecomputedResale`).
- `protectClampLot` cannot lower `storageLossPct`; the paid action is a bounded
  improvement, not a reset (`crop-quality.ts:2550-2560`).
- `settle_florist_demand` computes revenue from the persisted grade and market
  quote, never from a caller price; the booked lot value is only a basis
  (`flower-enterprise.ts:546-574`).
- Cooler capacity is capped by the built structure; holding more does not mint
  capacity (`infrastructure-assets.ts:506-548`).

## Findings

- **F-08-09 (Low):** the standalone custom-hire window view
  (`customHireWindowQuoteView`, `customHireWindowCostCents`) is not exposed by
  any registered tool. The cover quote itself is still visible on `manage_shop`
  repair-job data and machinery shop alerts.
- **F-08-06 (Low):** no cure process exists to price or complete.

## Gate verdict

**Partially passes.** Repair, shop, clamp protection, cooling, cull/disposal and
demand settlement are real, priced and once-keyed. Re-lift and a potato cure
process do not exist, and the custom-hire replacement quote is unreachable.
