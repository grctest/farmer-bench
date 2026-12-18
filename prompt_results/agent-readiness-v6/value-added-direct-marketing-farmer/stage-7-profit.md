# Stage 7 - Profit, NAV and repeatability

## Question
Reconcile raw cost, capital, labour/energy, spoilage, channel friction, receivables, inventory and NAV over a fixed-seed 365-day year; repeat a second batch/sale cycle; check traceability/withdrawal gates and invariants; make no payback claim without evidence.

## Run status
No fixed-seed run was dispatched. The recorded configuration is seed `'1'`, ruleset `realism_v1`, opening `standard` (40 leased acres, cash 10,000,000c, operating line 5,000,000c), horizon 365 days, difficulty `standard`, observability `full`, perturbation `baseline`. Every number below is arithmetic over source constants - `source-verified` - not a simulated outcome.

## Register economics (per raw kg, before raw-input cost)

`revenue = yieldRatio x salePriceCentsPerKg`; `cost = labourMinutesPerKg x 25c + energyCentsPerKg` (all from `PROCESSING_LINES` and `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE`).

| Line | Capital | kg/day | Revenue/raw kg | Cost/raw kg | Margin before raw |
|---|---:|---:|---:|---:|---:|
| cheese | 9,000,000 | 120 | 935.0 | 870 | +65.0 |
| butter | 4,500,000 | 180 | 427.5 | 485 | **-57.5** |
| canning | 3,200,000 | 240 | 1,080.0 | 660 | +420.0 |
| freezing | 5,600,000 | 300 | 1,455.0 | 630 | +825.0 |
| curing | 6,800,000 | 90 | 2,160.0 | 1,090 | +1,070.0 |
| bouquet | 1,800,000 | 160 | 3,864.0 | 1,060 | +2,804.0 |
| wreath | 1,500,000 | 120 | 3,060.0 | 1,415 | +1,645.0 |
| dried flowers | 1,200,000 | 200 | 2,030.0 | 770 | +1,260.0 |

## Raw costs
- Milk: catalog `42c/lb` (`src/farmbench/catalog/data/products/livestock.json`) = `92.6c/kg` at `LB_PER_KG`, before the component/SCC multiplier.
- Meat: pork `75c/lb` = 165c/kg; chicken `130c/lb` = 286.6c/kg; graded carcass `210c/lb` = 463c/kg.
- Produce: the raw lot carries its harvest cost basis, not a market purchase price; no produce purchase market exists.

## Line-level conclusions
- **Butter destroys value at every current outlet (VA-04).** `sell_product` pays 427.5c per raw kg with no channel premium. The best direct case is CSA's 22% premium plus the 9% transitional certification premium: `427.5 x 1.22 x 1.09 = 568.6c` against `485 + 92.6 = 577.6c`. It only turns positive if the milk component multiplier is near its floor and both premiums apply at once.
- **Cheese loses at `sell_product`** (`935 - 870 - 92.6 = -27.6c`) and earns `+178c` per raw kg at the CSA premium. At 120 kg/day that is `21,360c/day`; recovering the 9,000,000c line needs ~421 full-capacity days, beyond 365. The structure's resale value keeps NAV from collapsing, but operating profit alone cannot pay it back in the horizon.
- **Produce and flower lines are the viable core.** Canning at 240 kg/day and +420c before produce cost, freezing at +825c, curing at +1,070c before meat cost, and the flower lines at +1,260..+2,804c before flower cost all clear their processing cost from the register alone.
- **Capital and cash.** The opening is 10,000,000c. A cheese line alone leaves 1,000,000c and still needs a dairy herd, parlor and tank; butter leaves 5,500,000c. Canning (3,200,000c) or freezing (5,600,000c) leaves working capital to grow and process.

## Spoilage, channel friction and receivables
- Spoilage is a 60% haircut of the finished lot's book value, posted cash-neutrally to `losses`; it never mints cash. A well-run batch sold inside its shelf life avoids it.
- `sell_product` charges no spot friction on finished goods (the friction block at `markets.ts:1095-1134` runs only for the livestock branch). `sell_direct` charges packing labour (1,800c/h) but no bid/ask spread.
- Direct sales settle in cash. Only forward/deferred-pay contracts produce receivables; `settleDueCollections` releases them at the evening phase with a marketing credit, and the buyer-default haircut is a permanent loss when a default marker exists.

## NAV and durability
- A processing line is a `structures` row under the line id; `computeNav` values it through `structureNavBasisCents` (holding) and a 0.5 forced-liquidation haircut. The capital ledger debit sits in `equipment`, which NAV does not read, so there is no double count between the ledger and the structure row.
- Finished lots are ordinary inventory rows, valued at booked value (raw consumed value + costs), so processing is NAV-neutral at booking and profit appears only when the register sale price exceeds cost.
- Batch shelf-life ordinals are absolute (`yearIndex x 365 + day`), so expiry survives the year boundary; capacity day keys include the year index and reset correctly.
- `assertValueAddedState` runs every state check (`invariants.ts:158`) and enforces the line/batch caps, unique line ids, a known kind and the batch high-water mark, but it does not validate daily capacity, batch `lineId` references, `producedYearIndex`, or output-lot uniqueness (VA-12).

## Repeatability
A second cycle is mechanically available: capacity resets with the day key, the batch sequence is monotonic across pruned batches, and the same line can process another lot. A second line of the same kind is refused (`ALREADY_INSTALLED`), so expansion means another kind, not another copy. Selling a batch frees the active-batch slot once the Night pass prunes it (or immediately for the cap count, which filters by active output lots).

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | Pass | all processing/sale/disposal tools registered | source-verified |
| Reachable | Partial | produce/flower viable; dairy needs a large extra capital stack | source-verified |
| Executed | Pass | handlers mutate through the engine | source-verified |
| Effective | Partial | register and gates work; butter margin is negative | source-verified |
| Observable | Partial | status/alerts exist; expected revenue drifts from settlement | source-verified |
| Settled and durable | Pass | balanced entries, absolute expiry, NAV reads structures and lots | source-verified |
| Repeatable | Pass | second batch/cycle supported; duplicate line refused | source-verified |
| Economical | **Not established** | no dispatched seed; arithmetic shows butter negative and cheese payback > horizon | source-verified arithmetic / no runtime |

## Persona verdict
- Technical support: **Partially functional** (the loop executes and settles; gate parity and audit evidence gaps remain).
- Economic viability: **Not viable on current evidence** for the dairy-processing variant; **plausible but unproven** for the produce/flower variant.
