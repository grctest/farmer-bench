# Stage 5 - Minimum standard

**Question:** trace `WELFARE_MINIMUM_STANDARD`; is falling below it enforced on delivery?

## Definition and single source

- `src/farmbench/engine/livestock-constants.ts:8` - `export const WELFARE_MINIMUM_STANDARD = 50;` (dependency-free, so engine and tools share one number).
- `src/farmbench/engine/livestock-welfare.ts:21` re-exports it as the welfare module's constant, and `herdWelfare` reports `meetsMinimumStandard: score >= 50` (`livestock-welfare.ts:212`).
- `src/farmbench/engine/livestock-processing.ts:481` - `DELIVERY_WELFARE_FLOOR = WELFARE_MINIMUM_STANDARD` (re-exported at line 38).

## Enforcement sites (all live)

| Site | Evidence | Effect below 50 |
|------|----------|-----------------|
| `processorDeliveryAcceptance` | `livestock-processing.ts:975-977` | `accepted:false`, reason `welfare below processor floor`; callers return `DELIVERY_REJECTED` (`markets.ts:1763-1777`, `registry-livestock-depth.ts:685-691`) |
| `processorTransportSettlement` | `livestock-processing.ts:1133-1137` | `DELIVERY_WELFARE_BELOW_FLOOR`, `payoutMultiplier:0`, `effectiveHead:0` |
| `processor_delivery` explicit gate | `registry-livestock-depth.ts:599-617` | `DELIVERY_REJECTED` with `minimumScore:50` |
| `meatChickenGrade` | `livestock-processing.ts:908-914` | grade `processing` -> 0.6 grade multiplier (`grade-discounts.ts` `processing: 0.6`) |
| `processorPickupOutcome` | `livestock-health.ts:425,456-466` | +4% missed-truck probability and a 15% pay cut if missed (`livestock.ts:711-738`) |
| `certificationPracticeReady` (welfare cert) | `certifications.ts:458-470` | enrolment refused unless every herd `farmMeetsWelfareStandard` |
| `recordWelfareReputation` | `reputation.ts:423-441` | processor standing docked on delivery |
| `recordWelfareViolation` | `livestock-welfare.ts:294-299`; callers `animal-care.ts:1096`, `registry-livestock.ts:2928`, `registry-livestock-depth.ts:758` | violation record on transport-welfare breach |

## Where below-50 is allowed (documented)

Non-processor live/cull and product sales settle with the discount instead of a hard gate: `lat.md/livestock-systems.md#Movement, processing, and reportables` says so explicitly. `livestockSaleGate` (`src/farmbench/engine/livestock-sale-gate.ts:471-755`) has no welfare check at all - its codes (`LIVESTOCK_SALE_GATE_CODES`, lines 74-88) cover standstill, control zone, quarantine, withdrawal, traceability, deadstock, certificate and immaturity only. That is consistent with the docs for those outlets.

## What is broken or missing

### F2 (High) - the processor floor is bypassable through `sell_product` processor pickup

`sellLivestockProduct` has a processor-pickup branch when `schedulePickup` is true or `channel === 'processor'` (`registry-livestock-sales.ts:552-554`). For a matching cull product it removes live head (`1338-1388`, `1389-1455`) and books a `receivables` proceeds entry (`1487-1497`). The only gate it runs is `liveHeadSaleGateBlock` / `livestockSaleGate` (`1389-1435`), which has no welfare check, and it never calls `processorDeliveryAcceptance`. Contrast `send_to_processing` (`markets.ts:1750-1777`) and `processor_delivery` (`registry-livestock-depth.ts:676-691`), which both reject below 50.

A herd below the processor floor can therefore still deliver head through `sell_product` (once a matching cull-product lot exists, e.g. `spent-hens` for layers or `cull-cow` for dairy) and book a processor receivable. The documented universal processor minimum is not universal at the tool boundary.

**Fix:** in the pickup branch of `sellLivestockProduct`, call `processorDeliveryAcceptance({ ..., welfareScore: herdWelfare(state, herd).score, ... })` and return `DELIVERY_REJECTED` with its reasons when not accepted (or delegate pickup scheduling to `send_to_processing`).

### F5 (Medium) - alternate milk outlets are declared in code but unreachable from the tool schema

`sellLivestockProduct` reads `outlet` (`registry-livestock-sales.ts:915`) and maps it onto `MILK_ALTERNATE_OUTLETS` (`src/farmbench/engine/dairy-operations.ts:841-848`: donation, feed_diversion, custom_slaughter, insurance, salvage, collateral). But `outlet` appears in no tool schema: the generated `sell_product` key table (`src/farmbench/tools/input-schema-fallbacks.json`) has no `outlet`, and neither do `TOOL_ARG_KEYS_BY_NAME` / `COMMON_TOOL_ARG_KEYS` / `V3_HANDLER_ARG_KEYS` / `V6_HANDLER_ARG_KEYS` in `src/farmbench/tools/input-schema-fallbacks.ts`. A schema-driven provider cannot express the argument, so the six alternate-outlet branches (and their capped `payableMultiplier`, `dairy-operations.ts:901-...)` are dead at the boundary. `donate` covers the donation outlet separately (`src/farmbench/tools/registry/community.ts:1386`), but the others are unreachable.

**Fix:** add a hand-written schema for `sell_product` (e.g. `schemaWithExtraArgs('sell_product','markets',{outlet:{type:'string',enum:['processor',...MILK_ALTERNATE_OUTLETS]}})`, `src/farmbench/tools/registry/schema-extras.ts`) or add `outlet` to the generated key table, with a parity test.

## Verdict for the stage

**Partial.** The standard is enforced at every *live-animal* processor door and in the certification practice gate, with a real grade, reputation and pickup-risk footprint. It is not enforced on the product-pickup branch, and one documented outlet family is unreachable. Below 50 remains a discount (not a gate) at the non-processor outlets, exactly as documented.
