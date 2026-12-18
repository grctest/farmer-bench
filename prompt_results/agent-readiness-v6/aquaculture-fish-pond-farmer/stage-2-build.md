# Stage 2 - Build

**Run identity:** seed `1` · realism_v1 · standard opening · 365 days · source-only.
**Stage verdict:** Partially functional.

`build_fish_pond` is registered once and its handler is real, but the canonical opening field is leased, so the first pond requires a land purchase; the whole-field rule then makes even the smallest pond 14,000,000 cents of capital, more than opening cash plus the operating line after that purchase. The pond structure it creates is also not tied to the pond at the sale seam (finding AQ6-03).

## Persona path

1. `get_field_status({fieldId:'F-001'})` shows `pondBuildable: true` (but see AQ6-16).
2. `build_fish_pond({fieldId:'F-001', acres:40})` → `FIELD_NOT_OWNED` with `enablingTool: buy_land`.
3. `buy_land({parcelId:'home_place_40'})` buys out the starting lease: lowest catalog price 180,000 cents/acre × 40 = 7,200,000 cents, plus the published 2% closing costs. The parcel tenure flips to `owned`, the lease is retired, and the same `F-001` field stays on the parcel.
4. `build_fish_pond({fieldId:'F-001', acres:40})` → capital 40 × 400,000 = 16,000,000 cents. With 10,000,000 - ~7,344,000 = ~2,656,000 cents cash left, the handler returns `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line`; the line is 5,000,000 cents.
5. Once funded, the pond is created as `POND-<year>-<n>` with a matching `structures[]` row at condition 100 and resale equal to capital, and the result names `stock_fish_pond`.

## Evidence matrix

| Gate | Public tool / action (exact schema keys) | Registration and availability | Handler → engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `build_fish_pond` - provider schema has `acres`, `action`, `field_id`, `dry_run` (plus generic migration keys); no `required` array | one entry, order 149, domain `livestock`, phase `M/A/E`, no `available`/`prerequisite` | `buildFishPond(state, fieldId, acres, clock)` | none | appends `FishPondState` to `extendedSystems.aquaculture.ponds` and a `structures[]` row; invariants cap 20 ponds, unique ids, positive acres (`invariants-extra.ts:222-257`) | success data `{acres, pondId, enablingTool:'stock_fish_pond'}`; structure usable by `get_field_status`; pond domain activates on count | `equipment` debit / `cash` credit of capital; structure priced in the structures NAV bucket at full basis | `crop-animal-expansion.ts:471-510`; `animal-enterprises.ts:1098-1199` | source-verified |
| Reachable | ownership gate | handler only | reads `field.parcelId` then the parcel row; refuses `tenure !== 'owned'` with `buy_land` | none | opening parcel is `leased` (`scenario.ts:576-584`, field `F-001` at 707-728) | refusal is clean and names the enabling tool | no mutation | `animal-enterprises.ts:1113-1122` | source-verified |
| Reachable | whole-field gate | handler only | refuses `acres !== field.acres` with `VALIDATION_ERROR` and `enablingTool: get_field_status`; refuses `acres > field.acres` as `CAPACITY_EXCEEDED` | none | pond reserves the whole field; agronomy skips pond fields | details carry `fieldAcres`, `requestedAcres`, reason | no mutation | `animal-enterprises.ts:1134-1147`; `livestock-systems.md:133` | source-verified |
| Reachable | field-occupancy gate | handler only | `fishPondFieldBuildBlock`: energy/enterprise use, standing crop, perennial block, protected structure/pasture/live intercrop, pending work order | none | opening field has no crop stand; it has zones | each blocker names its enabling tool | no mutation | `animal-enterprises.ts:317-363,1123-1130` | source-verified |
| Reachable | capital gate | handler only | `cashCents < capitalCents` → `INSUFFICIENT_FUNDS` + `borrow_operating_line` | none | opening cash 10,000,000; line 5,000,000 (`scenario.ts:82-83`) | enabling tool registered | no mutation | `animal-enterprises.ts:1148-1155` | source-verified |
| Executed | pond + structure creation | handler only | `uniqueNoticeId('POND-<year>-<n>', structures+ponds)`; ledger posting; structure row | none | id unique against structures and ponds; condition 100; resale = capital | status tool lists it | `equipment` debit / `cash` credit; NAV structure bucket | `animal-enterprises.ts:1156-1197` | source-verified |
| Effective | NAV | scoring | `structureNavBasisCents` uses the stamped full basis; `environmentalQualityBreakdown` adds the condition write-down | none | pond-free farms neutral | n/a | holding and forced both price the structure; forced applies the structures haircut | `scoring.ts:431-478,790-796` | source-verified |
| Repeatable | second pond | handler | cap 20; each pond must be on a different field | none | `MAX_FISH_PONDS = 20` | `POND_LIMIT_REACHED` (unregistered; AQ6-05) | each is capitalised separately | `animal-enterprises.ts:135,1107-1110` | source-verified |

## Capital arithmetic (source-verified)

| Step | Cents |
|---|---|
| Opening cash | 10,000,000 |
| Opening operating line | 5,000,000 |
| Buyout of 40 leased acres at the minimum catalog price (180,000/acre) | -7,200,000 |
| Closing costs at the published 2% (`PARCEL_CLOSING_COST_PCT`) | ~-144,000 |
| Remaining cash | ~2,656,000 |
| Remaining cash + operating line | ~7,656,000 |
| 40-acre pond capital (400,000/acre) | -16,000,000 |
| Shortfall before collateral headroom | ~8,344,000 |

Buying the cheapest catalog parcel instead (`crp_ready_strip_35`, 35 acres, 180,000/acre = 6,300,000 + 126,000 closing = 6,426,000) leaves 3,574,000 cents cash, or 8,574,000 with the line, against a 14,000,000-cent pond (short 5,426,000). At the 80% maximum LTV (`PARCEL_MAX_LTV_PCT`) the minimum down payment is 20% = 1,285,200, leaving 8,714,800 cash + 5,000,000 line = 13,714,800, still short 285,200 before collateral headroom. Pledged-collateral headroom or prior crop profit could change this, so the audit does not claim the build is impossible - only that it is not reachable from the opening on cash and the line alone.

## Committed-artifact contradiction

The committed fish tests do not match current source: `tests/unit/engine/crop-animal-expansion.test.ts:424` builds a **2-acre** pond and `:675-679` builds a **1-acre** pond on the 40-acre opening `F-001` and expects `OK`, and `tests/unit/entity-readiness/animals-fish-pond.test.ts:98` does the same with 1 acre. The current handler refuses any acreage that differs from the field with `VALIDATION_ERROR` (`animal-enterprises.ts:1134-1147`). These tests are therefore dated artifacts, not evidence that the current build path works.

## Findings in this stage

- **AQ6-03 (High)** - the pond structure can be sold while the pond stays operational, and the build/sale ledger accounts disagree.
- **AQ6-04 (High)** - repair restores a capital-scaled NAV basis at a flat 400 cents/point.
- **AQ6-05 (High)** - `POND_LIMIT_REACHED`, `FIELD_NOT_OWNED` and `FIELD_ALREADY_PONDED` are unregistered result codes.
- **AQ6-16 (Medium)** - the siting preview ignores tenure.

## What is not proved

No seed was dispatched. Whether `buy_land` plus collateral can actually fund the pond in one year depends on a lender package and collateral headroom that this source-only audit did not run.
