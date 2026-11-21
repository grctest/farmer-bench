# Stage 5 — Transport (transport-welfare effects on the sale premium)

## Intended behavior (lat.md)

`lat.md/livestock-systems.md#Welfare and husbandry` says `transportWelfare` extends welfare to movement. `transportWelfare` (`src/farmbench/engine/livestock-welfare.ts:245`) specifies condition (`careful`/`standard`/`poor`), journey hours, shrink %, mortality %, a `payoutMultiplier`, a `welfareDelta`, and a buyer-visible `violation` flag for poor long journeys. Sale paths are supposed to price these effects into cash.

## What works now

- `transportWelfare` is **functional and used on three sale paths**, with real payout mutation:
  - `manage_livestock` live sale (`src/farmbench/tools/livestock/registry-livestock.ts:1319-1365`): reads `transportCondition` and `transportHours`, computes `transportWelfare`, applies shrink, commission and `transport.payoutMultiplier` to net revenue, and records a welfare violation when `transport.violation`.
  - `manage_livestock` auction (`src/farmbench/tools/livestock/registry-livestock-depth.ts:255-278`): same full `transportWelfare` treatment feeding `auctionSale`.
  - `husbandry_task cull` (`src/farmbench/tools/registry/animal-care.ts:640-718`): reads condition/hours, applies `transport.payoutMultiplier` to cull payout and records the violation.
- Seed-1 probe of the live sale path confirmed condition and hours are accepted and validated (allowed values `careful`/`standard`/`poor`, non-negative hours).
- `get_welfare_report` exposes transport-driven `welfareDelta` conceptually via its `issues`; transport violations post a `welfare` violation through `recordWelfareViolation` (`livestock-welfare.ts:211`).

## What is broken / missing now

- **`send_to_processing` ignores the full transport model (WP-03, Medium).** At `src/farmbench/tools/registry/markets.ts:1508-1532` the handler validates `transportCondition` but never reads `transportHours`; it uses a flat multiplier `careful ? 1.02 : poor ? 0.9 : 1`. It therefore applies none of `transportWelfare`'s journey-length penalty, shrink %, mortality %/mortalityHead, `welfareDelta`, or `violation` flag. A 20-hour "careful" journey earns the same 1.02 as a 1-hour one, and a poor journey never records a welfare violation. Seed-1 probe: `send_to_processing(sheep,5,careful)` paid 107406c (`welfareMultiplier 1.07406`) vs `poor` 94770c (`0.9477`) — the difference is the flat condition multiplier times the welfare premium, not journey-sensitive shrink or death loss.
- **Two processing paths disagree on the welfare floor.** `manage_livestock action=processor_delivery` (`registry-livestock-depth.ts:435-451`) calls `processorDeliveryAcceptance`, which rejects herds with `welfareScore < DELIVERY_WELFARE_FLOOR (50)` (`src/farmbench/engine/livestock-processing.ts:27,306-350`). `send_to_processing` (`markets.ts:1426-1535`) applies `saleGateForHerd`/withdrawal/quarantine gates but no welfare-floor rejection — a sub-50 herd is still sold at a discounted multiplier. So the documented "welfare gate on sale access" is enforced on one live path and bypassed on the other.
- **Duplicate premium formula (WP-04, Medium).** `processorDeliveryAcceptance` hardcodes `welfareScore >= 65`, `((score-65)/35)*0.08`, and `-0.1` below 50 (`livestock-processing.ts:337-342`) instead of importing `WELFARE_PREMIUM_FLOOR`, `WELFARE_MAX_PREMIUM`, and `WELFARE_MINIMUM_STANDARD` from `livestock-welfare.ts:17-23`. `livestock-health.ts:268` mirrors the floor as `PROCESSOR_WELFARE_MINIMUM = 50`. These can drift from the canonical welfare constants.
- **Processor-pickup welfare input is a health proxy (WP-08, Low).** `processorPickupOutcome` (`livestock-health.ts:271`) takes `welfareScore`, but `livestock.ts:525-533` supplies average `healthPct`, not `herdWelfare(...).score`. A low-welfare but healthy herd passes pickup; the "buyer welfare floor" at pickup is really a health floor.

## Exact fixes

1. In `send_to_processing` (`markets.ts:1508-1535`), read `transportHours`, call `transportWelfare({condition, hours, head, welfareScore: welfare.score})`, and apply its `payoutMultiplier` (plus shrink/mortality head accounting) in place of the flat multiplier. Record a `welfare` violation when `transport.violation`.
2. Route `send_to_processing` through `processorDeliveryAcceptance` (or add an explicit `welfareScore < WELFARE_MINIMUM_STANDARD` rejection) so the floor gate matches `manage_livestock processor_delivery`.
3. Replace the hardcoded `65/0.08/35/50` in `livestock-processing.ts:337-342` with imports of `WELFARE_PREMIUM_FLOOR`, `WELFARE_MAX_PREMIUM`, and `WELFARE_MINIMUM_STANDARD`; delete the `PROCESSOR_WELFARE_MINIMUM` mirror in `livestock-health.ts:268` and import the canonical constant.
4. Pass `herdWelfare(state, herd).score` into `processorPickupOutcome` from `livestock.ts:525-533` instead of `healthPct`.
