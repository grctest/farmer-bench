# Verification - elevator matrix

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Performed (source-only)

- Read the prompt in full and the shared context docs.
- Resolved named symbols with grep: `logisticsToolEntries`, `sellSpotToolEntries`, `marketsToolEntries`, `cropSaleRedirectFor`, `rankHaulDestinations`, `scheduleHaulBooking`, `bookedDeliveryBu`, `elevatorBuyerAlternatives`, `destinationRealizedPriceCents`, `ScaleTicket`, `elevatorQueueThroughput`, `elevatorQueueWaitHours`, `buildSettlementTicket`, `elevatorSettlementWithReputation`, `elevatorMoistureDisposition`, `inspectionDefectReveal`, `settledLotPriceCents`, `gradeDiscountFromPriceCents`, `sellSpotLot`, `lienSaleGuard`, `createMarketSystem`, `applyDeliveryWindowMisses`, `deliveryMissPenaltyCents`, `recordSaleReputation`, `getReputationScore`, `applyCropWorkOrderCompletion`, `advanceWetHoldingClocks`.
- Confirmed `rankHaulDestinations` is called by the matrix and haul paths and `scheduleHaulBooking` has no caller.
- Compared the two receiving-capacity computations (logistics.ts 678-690 versus `remainingReceivingBu`).

## Not performed

- No dispatcher probe, fixed-seed run, live provider or full check chain (no operator authorization).
- No runtime success claimed.

## Reproduce

```sh
grep -rn "remainingReceivingBu\|bookedDeliveryBu\|scheduleHaulBooking" src/farmbench/tools/registry/logistics.ts
```
