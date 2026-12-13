# Stage 5 - Crop-share and flex settlement

Source-only: no probe. Claims **source-verified**.

Symbols: `settle_crop_share` (`leases.ts:1604`, hand-written closed schema), `settleDueCropShare` (`lease-engine.ts:1160`), `cropShareLotPriceCents` (`lease-engine.ts:151`), `leaseStructureSettlement` (`lease-engine.ts:557`), `CROP_SHARE_KIND` (`lease-shared.ts`), `cropShareReservedQuantity` (`market-sale-paths.ts:38`), `upcomingObligationItems` (`obligations-night.ts:67`).

| Check | Source-verified behaviour |
| --- | --- |
| Structure authority | Derived from the agreement; fixed/grazing leases are refused ("only crop_share and flex leases settle through shares"). |
| Caller economics | `structure`, `commodityCycleIndex`, `flexSharePct`, `revenueCents`, `triggerCents`, `bonusSharePct`, `bushels`, `priceCentsPerUnit`, `price`, `landlordSharePct`, `inputCostCents` are all echoed in `ignoredArgs`. Price comes from `cropShareLotPriceCents` (engine quote through `settledLotPriceCents`); flex revenue from `leasedFieldRevenueCents`; trigger from the agreement. |
| Bushel/crop-share math | Delivered bushels are caller-chosen but bounded by `lot.quantity - cropShareReservedQuantity`; the landlord share is `CROP_SHARE_FIFTY_FIFTY_PCT / 100`; the scheduled item records `inventoryLotId`, `quantity` and `amountCents = revenueCents`.
| Reservation | A pending item reserves bushels through `cropShareReservedQuantity`, consulted by sale, haul and post-harvest paths; `terminate_lease` and settlement release it.
| Night split | `settleDueCropShare` (Night lending pass) sells the delivered bushels through the canonical `sellSpotLot` (cash to the tenant) and posts the landlord half as `rent` debit / `cash` credit.
| Flex | landlordCents = `max(leaseStructureSettlement(...), agreement.annualRentCents)`; post to `rent`/`cash`; the stored year is checked so another year's flex item is closed.
| Blocked paths | Missing lease, missing lot, no market quote, no unreserved bushels or short delivery close the schedule with a `CROP_SHARE_SETTLEMENT_BLOCKED`/`_SHORTFALL` notice and `enablingTool: settle_crop_share`, releasing the reservation.
| Caller mint/erase | A caller cannot set price, share, revenue or trigger; the delivery quantity moves real inventory and the split is balanced. No mint found.
| Payable wall | `CROP_SHARE_KIND` is in `PAYABLE_SCHEDULED_KINDS`, and the item's `amountCents` is the **gross revenue** for crop-share (half goes to the landlord) and the **base rent** for flex (the actual landlord payment can be higher). The wall is therefore overstated for crop-share and understated for flex (FL-5, Medium).

Evidence matrix: Exposed pass, Reachable pass, Executed pass, Effective pass, Observable partial (payable wall misstates the landlord amount), Settled pass, Repeatable pass.

Stage verdict: **partially functional** - settlement itself is sound and anti-mint, but the obligation readout misstates what will be paid.
