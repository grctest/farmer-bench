# Stage 6 - Sale and profit

**Verdict: Not functional** (source-verified; not runtime-probed).

`sell_product` is the only outlet that can settle honey, and on an apiary-only farm it is neither advertised nor able to accept a freshly harvested honey lot. The channel gate, buyer standing, lot holds, residue guard, caller-price rejection, once-keyed settlement and NAV buckets are all implemented behind that door, but the persona cannot get through it.

## Evidence matrix

| Gate | Finding | Source | Evidence class |
|---|---|---|---|
| Exposed | `sell_product` is registered in the markets group | `src/farmbench/tools/registry/markets.ts` (`marketsToolEntries`) | source-verified |
| Reachable | **fails**: `sell_product` is in `LIVESTOCK_ONLY_TOOLS` and is admitted only when `hasDomain(state,'livestock')` or value-added inventory exists; apiary activates `apiary`/`bees`, never `livestock` | `src/farmbench/tools/registry.ts:1041-1051,1058-1077`; `src/farmbench/engine/active-domains.ts:13-17` | source-verified |
| Reachable | **fails**: even when callable, a harvested honey lot has no origin lineage, and honey is residue-tested, so the sale returns `TRACEABILITY_INCOMPLETE` | `src/farmbench/tools/livestock/registry-livestock-sales.ts:759-771`; `src/farmbench/engine/food-safety.ts:17-29,432-455`; `registry-apiary-harvest.ts:373-390` | source-verified |
| Executed | the sale path validates product, unit, lots, channel, buyer gate, welfare, certification, residue draw and posts one balanced settlement | `registry-livestock-sales.ts:476-830,830-1518` | source-verified |
| Effective | honey channels are `spot`/`auction`/`processor`; auction only inside days 60-240; buyer band caps channel lb (2000/500/100) and a suspended band blocks | `registry-livestock-sales.ts:566-605,1074-1154`; `src/farmbench/engine/apiary-quality.ts:999-1045` | source-verified |
| Effective | caller prices and grade/standing attestations are rejected or echoed, never priced | `registry-livestock-sales.ts:205-217,483-530` | source-verified |
| Effective | honey withdrawal/ residue holds are re-checked at sale, not only at harvest | `src/farmbench/tools/livestock/registry-apiary-harvest.ts:36-59`; `food-safety.ts:1024-1039` | source-verified |
| Observable | `get_apiary_quality`, `get_food_safety_status` and observation publish grade, standing, hold countdowns and taint | `foundation.ts:778-900`; `observe.ts:4484-4516` | source-verified |
| Recoverable | residue block names `clear_honey_residue`; withdrawal block names harvest-after-clear; channel cap names the saleable lb | `registry-apiary-harvest.ts:44-58`; `registry-livestock-sales.ts:1129-1153` | source-verified |
| Settled/durable | one posting: proceeds debit, inventory book-value credit, margin to `livestock_sales`; lots are reduced in place; processor channel books `receivables` and the Night pass pays it | `src/farmbench/engine/livestock-value.ts:369-420`; `src/farmbench/engine/market-system.ts:1124-1173` | source-verified |
| NAV | apiary value + honey inventory + honey-grade bucket feed `computeNav` | `src/farmbench/engine/scoring.ts:805-808,662-668` | source-verified |

## Trace

- **Public tool/action and schema.** `sell_product` with `product: honey_extracted`, `qty` (integer lb), optional `channel: spot|auction|processor`, `schedulePickup`, `pickupDay`. `manage_bees` `sell_honey|sell|trade` is not a sale path (HNY-19).
- **Availability predicate.** Hidden by the livestock-domain gate above (HNY-07).
- **Handler.** `marketsToolEntries` → `sellLivestockProduct`; honey is in `NON_ANIMAL_LIVESTOCK_PRODUCTS`, so no head is removed (`registry-livestock-sales.ts:193-203`).
- **Engine mutation.** Inventory lots reduced by sold lb and book value; ledger posted; apiary standing/metadata updated at harvest only.
- **Scheduler/Night caller.** Processor pickups settle on the Night `settleDueProcessing` pass; spot settles synchronously.
- **Persisted state and invariants.** Lots must exist with matching unit; book value removed proportionally; ledger must stay balanced (`assertLedgerBalanced`).
- **Observation/alert.** Channel cap, suspension, withdrawal, residue and lien refusals are specific and non-destructive.
- **Ledger/NAV settlement.** Sale posts proceeds against removed book value; unsold honey stays in `inventory` and is haircut 15% on the forced basis (`scoring.ts:1054-1080`).
- **Repeatable/economical.** Repeat sales are possible while quantity remains; buyer band caps one sale, not the day.

## Findings that block this stage

- **HNY-07 (Critical):** `sell_product` is not provider-visible on an apiary-only farm, so the only honey outlet is unreachable. Fix: admit `sell_product` when `hasDomain(state,'apiary')` (or when a `honey_extracted` lot exists) in `src/farmbench/tools/registry.ts#availableToolsForState`, keeping the existing livestock/value-added exceptions.
- **HNY-08 (Critical):** `harvestApiaryHoney` mints `HNY-<year>-<day>-<phase>-<n>` with no `origin`, `seedLot`, `harvestReport` or `processedFromLotId`; `traceabilityComplete` therefore fails and honey is in `RESIDUE_TESTED_PRODUCTS`. The unit tests have to hand-patch `origin: {herdId:'H-001', ...}` before a honey sale succeeds (`tests/unit/runner/apiary-tools.test.ts:52-59`; `tests/unit/engine/apiary-hive-management.test.ts:62-78`), which is committed-artifact confirmation that no public path supplies it. Fix: stamp a typed apiary origin (or harvest report) on the lot in `harvestApiaryHoney`, or exempt `honey_extracted` from the generic traceability check because `apiarySaleBlocked` already owns its lineage/withdrawal gate - and keep the residue draw.

## Economic result (source-derived arithmetic, not a run)

Assumptions: 30 colonies at the cap, nectar season 181 days, forage weather 0.6-0.8, colony near full health, one pollination contract, calibrated mid-points (`CALIBRATED_APIARY`: 55-75 lb surplus, 500c/lb local, 25-35% winter loss, 6,500-9,000c pollination/hive, 800c treatment, 60 lb winter reserve).

| Line | Per hive-year |
|---|---|
| Model honey yield `0.08 kg/day × (pop/10,000) × health × forage × 181` | ~31-41 lb (vs calibrated 55-75) |
| Honey revenue at 500c/lb (if sellable) | ~15,500-20,500c |
| Pollination revenue at the 7,750c midpoint | up to 7,750c |
| Winter replacement cost (30% × 25,000c) | -7,500c |
| Winter syrup (27.2 kg × 120c/kg) | -3,266c |
| Varroa treatment (1-3 doses) | -800 to -2,400c |
| Extraction labour (~1 h owner rate) | ~-1,800c |
| **Net with honey + pollination** | **~+10,000 to +13,000c** |
| **Net when only pollination can settle (current source)** | **~-5,000c plus hive capital** |

The honey line is unreachable today, so the apiary-only enterprise runs at a loss in year one and the second harvest/sale cycle has the same blocker. No fixed-seed apiary-only margin exists as evidence (**HNY-01** remains open); the only committed apiary artifacts are two single-seam seed-3 lens counterfactuals (`docs/reference/scripted-year-baseline.json`, entries 34 and 74).
