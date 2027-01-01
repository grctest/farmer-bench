# 06 — Sale

## Scope

Trace `manage_livestock action=collect product=milk unit=kg`, raw-lot minting, and
`sell_product product=milk`: withdrawal/SCC/temperature parity, caller overrides,
spoilage, cash and processor acceptance.

## Stage verdict

**Partially functional (source-verified).** Lot minting, the shared processor gate,
withdrawal/temperature parity, caller-override rejection, spoilage, cash settlement
and traceability all work. Defects: the SCC ceiling differs between collect and
sale (MC-05), alternate outlets bypass milk quality (MC-06), the tank-capacity gate
is soft (MC-04), multi-herd temperature can disagree (MC-03), and a `unit=kg` milk
lot is not settleable through `sell_product` (MC-13).

## Evidence matrix

| Gate | Public surface | Registration → availability | Handler / engine | Persisted state | Evidence |
|---|---|---|---|---|---|
| Exposed | `manage_livestock action=collect product=milk` | `livestockToolEntries`, phase `M/A/E`, prerequisite `livestock` | `collectLivestock` | lot with `milkFatPct`, `milkProteinPct`, `scc`, `grade`, `netPriceMultiplier`, `origin` | source-verified |
| Exposed | `collect ... unit=kg` | same | `rawInputProductId('milk') = 'milk'`; `lotQuantity = round(stockUnits / LB_PER_KG)`; `lotUnit = 'kg'` | kg-denominated milk lot | source-verified |
| Exposed | `sell_product product=milk` | `marketsToolEntries`, order 52, phase `M/A/E`, `LIVESTOCK_ONLY_TOOLS` via `hasDomain(livestock)` | `sellLivestockProduct` | cash, inventory, ledger | source-verified |
| Reachable | milk hold / antibiotic / withdrawal / quarantine | `milkHoldStatus`, `antibioticScreenPositive`, `checkLivestockSaleAllowed`, `livestockSaleGate`, `matchingWithdrawalActive` | all return specific codes with `enablingTool` | read from herd | source-verified |
| Executed | dispatch validation | `validateToolArgs` (Ajv) + `normalizeToolArgKeys`; `fallbackArgKeysFor('sell_product')` / `manage_livestock` include `product`, `qty`, `quantity`, `unit`, `herdId`, `animalIds`; `product` maps to `product_id`; `qty`/`quantity` parsed by handler | `invokeTool` | — | source-verified |
| Effective | parity processor gate | `milkOutletBlock` uses the persisted lot quality; `bulkTankObservation` temperature; `milkSettlementValueCents` applies the frozen multiplier | `milkOutletBlock` | cash | source-verified |
| Effective | caller overrides rejected | `ignoredLotOutletArgs` + explicit ignored list (`tankTempC`, `scc`, `milkFatPct`, `milkProteinPct`, `netPriceMultiplier`, ...); price args rejected (`INVALID_SALE`) | `ignoredCallerArgs` | — | source-verified |
| Effective | spoilage | `milkSpoilageShare(tankTempC, daysUncollected*24)`; `daysUncollected` from oldest `lastMilkDay` across dairy herds | — | revenue reduced | source-verified |
| Effective | payout | `milkCollectValueCents` (book) + `milkSettlementValueCents` (sale); `livestockSaleBookValueEntries` posts balanced entries | `postLedgerEntry` | `finance.cashCents`, `inventory` | source-verified |
| Durable | lot unique id & safe ints | `LIV-${herd.id}-${y}-${d}-${phase}-${postings+1}`; `assertUniqueIds`; collect checks `Number.isSafeInteger(valueCents)` | `invariants.ts#assertUniqueIds` | state invariant | source-verified |

## Trace detail

- **Collect (lb):** requires a delivered parlor or robot, a serviceable bound tank,
  no milk hold, no positive antibiotic screen, a non-positive withdrawal gate, and
  held `productUnits > 0`. It runs `milkAndBlock` with the bound herd's `tankTempC`
  and `sccLimit: 400` (MC-05), derives components, prices the lot, persists the
  grade/multiplier, draws `productUnits`, books the lot at catalog value and opens
  `inventory` (debit) / `livestock_sales` (credit).
- **Collect (`unit=kg`):** `rawInputProductId('milk') === 'milk'` and the catalog
  unit is `lb`, so the kg branch is accepted; the lot is minted with
  `productId: 'milk'`, `unit: 'kg'`, `quantity: round(stockUnits / LB_PER_KG)`.
  `sellLivestockProduct` filters `lot.unit === 'lb'`, so a kg lot cannot be sold
  here (it is a processing input). This is fine for a processor-only persona **only
  if** `unit` is left at its default; it is a trap otherwise (MC-13).
- **Sale gate order:** product/lot resolution → milk-hold → withdrawal/quarantine
  (`livestockProductGateBlock` → `livestockSaleGate`) → traceability/residue →
  certification/welfare stage multiplier → per-lot `sharedOutletLotBlock` →
  `milkOutletBlock` (grade/SCC/dump) → `milkAndBlock` (withdrawal/SCC at 750) →
  settlement. `tankTempC` is not clamped: `bulkTankObservation(welfareHerds)`
  supplies the head-weighted temperature, so a warm tank raises the price cut or
  refuses (`dumpShare >= 1` → `COOLER_FAILURE`).
- **Spoilage & dump:** `revenueCents` is cut by `(1 - tankDumpShare)` and
  `(1 - milkSpoilageShare)`; a full dump refuses.
- **Overrides:** all quality/price/scc/fat/protein/grade/outlet/`tankTempC` caller
  keys are reported in `ignoredCallerArgs`; explicit price args return
  `INVALID_SALE` (`product price is catalog-controlled`).
- **Lot lineage:** sale output includes `lotLineage` (`lotId`, `sourceLotId`,
  `sourceHerdIds`) when a residue test ran; residue tests scope to the lot's own
  source herd via `lotWithdrawalProbe`.
- **Repeat cycles:** sale decrements `lot.quantity`/`valueCents`; a second collect
  creates a new lot id because the ledger posting count has advanced. The consume
  cycle is repeatable by construction; no runtime probe confirms it.

## Gaps

- **MC-05 (High):** SCC ceiling split (collect 400 vs sale/calibrated 750).
- **MC-03 (Medium):** collect gates the bound herd's `herd.tankTempC`; sale gates
  the head-weighted average across **all** dairy herds (`bulkTankObservation`).
  Multiple herds with different tank temperatures can make collect pass while sale
  refuses (or the reverse).
- **MC-04 (Medium):** tank-capacity check
  `if (usedL > tank.milkCapacityL)` (a) is off by one (`==` passes) and (b) does
  not add the incoming `stockUnits` litres; there is no invariant bounding
  `bulkTankOccupancyLitres` against capacity, and `finalizeHerdTick` silently
  clamps held units to `BULK_TANK_CAPACITY_L` (2000 L) without a loss posting.
- **MC-06 (High):** alternate outlets do not enforce milk quality. `sell_product`
  accepts `outlet` from `MILK_ALTERNATE_OUTLETS` and routes through
  `milkOutletBlock`, but the separate `donate` tool (community) and neighbour trade
  use `lotConsumptionBlock` / `neighbourSaleBlock`, which contain no SCC or tank
  temperature gate; a warm-tank or high-SCC milk lot can be donated.
- **MC-13 (Medium):** `collect unit=kg` mints a kg milk lot that `sell_product`
  cannot settle (only `lb` lots are matched). The persona does not process dairy, so
  this path is a dead end unless documented.
- No runtime probe was run.

## Post-remediation (2026-12-31)

- **MC-05 — fixed:** collect uses the same 750k `MILK_SCC_THRESHOLDS.limit` as
  sale.
- **MC-03 — fixed (in tree):** collect now gates on
  `bulkTankObservation(all dairy herds)`, the same hottest-tank authority as sale.
- **MC-04 — fixed:** occupancy invariant, overflow loss posting, and corrected
  capacity semantics.
- **MC-06 — fixed:** `neighbourSaleBlock` routes milk lots through
  `milkOutletBlock`, so `donate` and neighbour trade refuse high-SCC and
  full-dump-warm lots with `SCC_REJECTED`/`COOLER_FAILURE`.
- **MC-13 — fixed:** `collect product=milk unit=kg` returns `VALIDATION_ERROR`
  naming the catalogue `lb` unit.
