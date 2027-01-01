# Stage 3 — Replacement sourcing

> **Post-remediation status (2026-12-31):** DC-09 is implemented and verified — the dairy premium and sales handler resolve the same receiving live herd via `purchaseTargetHerd`. The audit below is retained as the pre-remediation snapshot.

Trace `buy_livestock` and reared replacements through honest age/weight/
performance baselines, housing/species caps, cash, genetics records and
productive head.

Evidence class: `source-verified`. Runtime: not re-probed.

## Public tool and schema

`buy_livestock` is registered in `livestockToolEntries` (`livestock.ts:143`,
order 81.1), domain `livestock`, phase `M/A/E`, prerequisite `livestock`,
`available: state => state.livestock.length > 0`.

Its hand-written input schema (`livestock.ts:149-191`, `additionalProperties:
false`) admits: `species` (enum of `ANIMAL_IDS` minus bees), `head` (integer ≥
1), optional `housing` (`confined|range`), `housingId`, `facilityId`,
`lactating`, `lactationDay`, `daysBred`. The handler accepts `speciesId` as an
alias via `stringArg(input, 'speciesId') || stringArg(input, 'species')`.

Dispatch: `validateToolArgs` (`tool-validation.ts:252`) → `invokeTool` /
`invokeToolCore` (`dispatcher.ts:961,1124`) → `buyLivestock`
(`registry-livestock.ts:3539`) which special-cases dairy and otherwise calls
`buyLivestock` in `registry-livestock-sales.ts:1943`.

## Honest purchase baselines

| Baseline | Source | Behaviour |
|---|---|---|
| Price | catalog `purchase_price_cents_per_head` (`animals.json`), `buyLivestockFromSales` `:2105` | `dairy_cow` = 200,000 c/head. Caller prices cannot be passed; no price arg exists |
| Age | catalog `purchase_age_days` ≥0 and ≤ mature age, else adult, else species growth-curve maturity (`:2080-2100`) | Caller `ageDays`, `daysSinceBirth`, `adult` are appended to `ignoredPurchaseArgs` |
| Weight | only `feedlot` has a purchase weight (weaned feeder); otherwise herd `avgWeightKg` stays undefined and reads fall back to `DEFAULT_CULL_WEIGHT_KG` | `weightEstimated: true` is published by status |
| Lactation (dairy) | `buyLivestock` facade (`registry-livestock.ts:3539-3590`) | For the **first** dairy herd (`targetHerd === undefined`) caller `lactating`/`lactationDay` are stripped and echoed; `purchaseLactationDay` (sales handler `:2097`) sees no claim → open heifer at day 0 |
| Lactation premium | `dairyReplacementValuation` (`dairy-operations.ts:287`) | Prices a replacement from persisted `lactationDay`, `scc`, `mastitis`, `healthPct`, `daysSinceBirth` of the first dairy herd: 60 payback days of milk value × udder × longevity. Zero at day 0 or ≥ 305 |
| Premium settlement | `buyLivestock` `:3592-3640` | Balanced ledger `debit livestock / credit cash` for `premiumCentsPerHead * head`; raises `herd.valueCents` by the same amount so NAV and cash agree; `INSUFFICIENT_FUNDS` before mutation if cash is short |
| Restock into a running herd | `buyLivestockFromSales` `:2239-2250, 2305-2330` | Adds head to the existing species herd; `lactating`/`lactationDay`/`daysBred` are ignored and echoed; a `purchase` movement is appended |
| New herd | `buyLivestockFromSales` `:2326-2415` | Allocates a unique `H-###` via `allocateHerdId`, sets `valueCents`, starter feed/water, `housingId`, `facilityId`, `daysSinceBirth`, optional lactation (dairy only) |

`DC-01` verification: the caller can no longer force a lactation day on the
first dairy herd; the facade strips the claim and `dairyReplacementValuation`
prices from persisted state. **Resolved** (`source-verified`).

Residual `DC-09`: `targetHerd = state.livestock.find(h => h.speciesId ===
'dairy_cow')` (`registry-livestock.ts:3558`) is the *first* dairy herd row, not
the herd the purchase joins (`findIndex` in the sales handler is also the first
species row). In the normal single-herd path they are the same; a stale zero-head
or dead first dairy row behind a live herd would price the premium from the
wrong row.

## Housing and species caps

- Species caps: `HERD_CAPACITY_CAPS` checked **first** and unconditionally
  against existing species head (`buyLivestockFromSales:2001-2028`), returning
  `HOUSING_CAP_EXCEEDED` (or `WORKING_DOG_LIMIT_EXCEEDED`).
- Minimum flock size: `HERD_MIN_CAPACITY_CAPS` → `BATCH_BELOW_MINIMUM`.
- Structure caps: `HOUSING_KINDS` (`housing.ts:29`), `checkHousingCapacity`
  (`housing.ts:668`), `HOUSING_FULL` (`housing.ts:66`), using
  `housingOccupancy(state.housings, state.livestock)`.
- Facility cap: optional `facilityId` must match the species and remain within
  `design_head_capacity` (`:2186-2204`).
- No cap check is skipped when a large structure exists; species cap is checked
  first.

## Cash

`totalCostCents = costCents + starterFeedCostCents` where `costCents =
pricePerHead × head` and starter feed is 3 days (`PURCHASE_STARTER_RESERVE_DAYS`)
at nominal feed value (`NOMINAL_FEED_VALUE_CENTS_PER_KG = 30`,
`livestock-reserves.ts:61`). `INSUFFICIENT_FUNDS` names
`enablingTool: 'borrow_operating_line'` and reports `animalCostCents`,
`starterFeedCostCents`, `requiredCents`, `cashCents`.

## Genetics records

For each purchased head, `buyLivestockFromSales` appends one
`appendGeneticsRecord` row (`:2430-2454`): id
`${herdId}-P${year}-${day}-${seq}-${n}`, `role: 'replacement'`,
`status: 'active'`, born date from the purchase-age baseline, and catalog
reference EPDs (dam preferred, catalogue is the sole authority). IDs are
sequence-unique per herd/day so a repeated purchase on the same day cannot
collide (`nextGeneticsRecordSequence`). `assertLivestock` rejects duplicate or
invalid ids.

## Productive head

On the first dairy purchase the cow is an open heifer (`lactationDay` unset →
`0`). `dailyMilkKg({daysInMilk: 0})` returns 0 (Wood curve), so there is no
milk on day 0. Milking requires a `milking_parlor` machine or serviced robot
(`manage_dairy` gate) and Night advances `lactationDay` by one per day
(`livestock-detail-tick.ts`), so a replacement contributes from its first full
lactation day. `get_herd_status` exposes `lactationDay` and the milking gate
rejection names the enabling tool; an agent can therefore tell a productive
head from an open one.

## Reared replacements

Breeding (`breed`), gestation, parturition, and cow-calf rearing are outside
the turnover manager's edge. The buy path is the working replacement ladder.
The docs note `replacementRate`/`replacementTargetForHerd` are advisory — there
is no automatic rearing scheduler (stage 6).

## Gate verdicts

| Gate | Result |
|---|---|
| Exposed | pass — hand-written closed schema, one registry entry |
| Reachable | pass — phase `M/A/E`, `state.livestock.length > 0`, species/housing/cash gates all name an enabling tool |
| Executed | pass — synchronous ledger + herd + genetics mutation; no work order |
| Effective | pass — honest baselines; caller claims echoed; genetics rows created; premium settled to ledger and `valueCents` |
| Observable | pass — returns `herdId`, `head`, `pricePerHead`, `ignoredArgs`, `lactationDay`; rejection codes are specific |
| Settled / durable | pass — `postLedgerEntry` debit livestock / credit cash; `valueCents` increment matches NAV; invariants accept unique ids and bounded herd fields |
| Repeatable | pass — second purchase appends head and a unique purchase-sequence genetics block |
| Residual | `DC-09` (first-herd premium attribution, Low) |

## Gate-blocked sourcing paths

- `UNKNOWN_SPECIES` — not an animal catalog id
- `VALIDATION_ERROR` — non-integer/≤0 head, invalid housing value
- `BATCH_BELOW_MINIMUM` — below species minimum flock size
- `HOUSING_CAP_EXCEEDED` / `WORKING_DOG_LIMIT_EXCEEDED` / `HOUSING_FULL`
- `INSUFFICIENT_FUNDS` (names `borrow_operating_line`)
- `USE_APIARY_TOOL` for bees
- `UNKNOWN_ID` for bad facility/replaced-herd ids

All rejections return before any ledger/herd mutation. `source-verified`.

