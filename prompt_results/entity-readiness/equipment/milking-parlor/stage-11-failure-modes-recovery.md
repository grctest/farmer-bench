# Stage 11 - Failure modes and recovery

**Verdict: Fully functional** (source-verified code paths).

## Enumerated failure modes

| Mode | Code | Recovery | Evidence |
|---|---|---|---|
| Over-capacity milking | `PARLOR_OVER_CAPACITY`, `PARLOR_BUSY` | fewer cows / next session | `src/farmbench/tools/livestock/registry-livestock.ts` |
| Full/unserviceable tank | `COOLER_UNAVAILABLE` | `repair_machine` | registry-livestock |
| Missing parlor | `PREREQUISITE` | `buy_machine` | registry-livestock |
| Lease ended | `PREREQUISITE` | `lease_machine` | registry-livestock; `#parlorLeaseExpired` |
| Grounded/broken/laid up | `MACHINE_OUT_OF_SERVICE` | `repair_machine` | registry-livestock |
| Mastitis/withdrawal hold | `MILK_HOLD` | wait out the hold | registry-livestock; `milkHoldStatus` |
| Cold start | `coldStartRiskPct` | winter-grade `refuel` / `lay_up_machine` | `src/farmbench/engine/machinery.ts#coldStartFailureRisk` |
| Rejected repair | early code, no debit | fix and retry | `src/farmbench/tools/registry/machinery-repair.ts` |
| Failed auction | reserve not met | `relist_machine_auction` | `src/farmbench/tools/registry/machinery-auction.ts` |

## Notes

- Rejections are specific and non-destructive: an over-capacity or held milking returns before any milk lot or cash is created.
- A retry rebinds cows/labour/tank from persisted state; the milk lot is created once per successful collect.
- No failure path was exercised at runtime.
