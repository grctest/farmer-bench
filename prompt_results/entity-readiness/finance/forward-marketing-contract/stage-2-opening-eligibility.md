# Stage 2 - Opening and eligibility

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Tool | `sign_contract` -> `signForwardContract` | `tools/registry/markets.ts:403`, `:558`; `engine/marketing-contracts.ts:404` | source-verified |
| Term validation | crop, buyer, unit (not acre), quantity, integer price > 0, delivery day 1..365, slot, type | `marketing-contracts.ts:413-439` | source-verified |
| Payment-day rules | deferred-pay requires 1..365 and after delivery; forward forbids it | `marketing-contracts.ts:428-432`, `:513-525` | source-verified |
| Buyer capacity | `capacityBu` finite/positive, quantity <= capacity | `marketing-contracts.ts:440-464` | source-verified |
| Moisture spec | `maxMoisturePct` 0..100 | `marketing-contracts.ts:465-477` | source-verified |
| Blacklist gate | `BUYER_BLACKLISTED` with appeal tool | `marketing-contracts.ts:479-491` | source-verified |
| Slot phase gate | delivery slot already passed -> `VALIDATION_ERROR` | `marketing-contracts.ts:496-512` | source-verified |
| Unique id + dates | contract record with absolute delivery/payment year | `marketing-contracts.ts:641-680` | source-verified |

## Trace

Invalid terms return the original state with a code and no record. A valid signing appends exactly one contract and reserves no cash (a sale obligation, not a purchase). The delivery year is absolute (`deliveryDay < clock.day` rolls to next year, `marketing-contracts.ts:492-495`), so a year boundary is handled.

## Stage verdict

**Fully functional.** Eligibility and capacity gates are explicit, rejection is non-destructive, and dates are unique per contract id.
