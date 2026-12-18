# Stage 8 - Products and quality grading

**Verdict: Partially functional.**

**Evidence basis:** source-verified. Runtime not re-probed (operator constraint).

**Persona record:** seed `farmbench-swine-audit-01`; ruleset `realism_v1`;
detail `individual`; opening `standard`; horizon 365 days.

## What the design intends

Swine yield pork at 75 cents/lb, piglets at 5,000 cents/head and manure, with a
140 kg market endpoint. `processorDeliveryAcceptance` and `livestockSaleGate`
admit only animals meeting weight, health, withdrawal and traceability. Grade and
live weight are persisted, never seller-supplied. A piglet cannot be passed off as
market pork or vice versa. Processing yield, carcass grade and the two price
references are consumed at settlement, and `transportWelfare` applies to the haul.

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `send_to_processing` (markets): `herdId`, `species`, `headCount`, `pickupDay`, `processorId`, `transportCondition`, `transportHours` | `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | processing branch | removes head/value, books processing receivable, slot ledger | Night pickup of the scheduled item | slot ledger; movement rows | delivery acceptance reasons | receivable; book-value margin | `src/farmbench/tools/registry/markets.ts` (processing branch) | source-verified |
| Exposed | `process_livestock` (92.5): `herdId`, `headCount`, `product`, scope ids | `animal-care.ts` | processing handler | removes head, mints inventory lot, posts processing gain/loss | none | lot provenance and quality | grade in result | inventory debit / livestock credit / sales margin | `src/farmbench/tools/registry/animal-care.ts` | source-verified |
| Effective | `process_livestock` prices every removed head at `herd.avgWeightKg` (or the species default) with no per-head weight, market-readiness or processor weight gate | `livestockProductLotAmounts` | handler | mints lot value | none | none | none | inventory/sales credit (SW-18) | `src/farmbench/engine/animal-enterprises.ts#livestockProductLotAmounts` | source-verified |
| Exposed | `sell_product` (`product`, `qty`, `channel`, `pickupDay`, `schedulePickup`, `outlet`) | livestock sales registry | `sellLivestockProduct` | reduces inventory lot, posts cash/receivable | optional processor pickup item | lot quantity/value; traceability | residue rows, lineage | cash or receivable | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | source-verified |
| Exposed | `manage_livestock action=collect` (`product`, `unit`, `inventoryLotId`) | action table | `collectLivestock` | moves herd product units into inventory | none | product units invariant | n/a | inventory credit | `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` | source-verified |
| Reachable | pork base 75c/lb, piglet 5,000c/head, manure 2c/kg in the catalog | `products/livestock.json` | pricing readers | none | none | none | none | catalog base | same | source-verified |
| Executed | `send_to_processing` refuses an unweighed swine carcass (`VALIDATION_ERROR`, enabling weigh session) | markets processing branch | handler | none | none | `avgWeightKg` | reason | none | same | source-verified |
| Executed | weight bounds from market weight: 0.6 x 140 = 84 kg min, 1.4 x 140 = 196 kg max; processor acceptance refuses outside | `processorWeightBounds`, `processorDeliveryAcceptance` | handler | none on refusal | none | none | `DELIVERY_REJECTED` reasons | none | `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` | source-verified |
| Executed | swine carcass grade derived from persisted weight, condition, health and quarantine (`A/B/C/processing`) | `swineCarcassGradeForHerd` | handler | none | none | herd reads | grade in result | grade multiplier | `src/farmbench/engine/livestock-processing.ts#swineCarcassGrade` | source-verified |
| Executed | caller `grade`, `avgWeightKg`, `price` keys are echoed as ignored; only persisted truth settles | markets / sales handlers | handlers | none | none | none | `ignoredArgs` | none | same | source-verified |
| Executed | `livestockSaleGate` (withdrawal, quarantine, standstill, clinical, certificate, deadstock) runs before head removal on every outlet | `livestockSaleGate` | all sale handlers | none on refusal | none | persisted reads | coded refusal | none | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified |
| Effective | processor payout = weightLb x 0.74 dressing x 75c x grade multiplier, then transport, standing and late-sale multipliers | markets processing branch | handler | receivable amount | Night | scheduled item | `payoutBasis`, `carcassGrade` | receivable / margin | same | source-verified |
| Effective | transport welfare: condition + hours -> score, shrink, mortality, payout multiplier; below floor rejects | `transportWelfare`, `processorTransportSettlement` | handler | effective head and payout | none | none | transport score and issues | payout reduced | `src/farmbench/engine/livestock-welfare.ts#transportWelfare` | source-verified |
| Effective | piglet lot is only minted from weaned head (weanedHead + wean gate); product ids differ (`piglet` vs `pork`), and the lot carries `processedFromLotId` and origin | `process_livestock`, `weanedSaleProductId` | handler | inventory lot | none | weaned premium bounded by invariant | n/a | piglet at 5,000c/head | `src/farmbench/engine/livestock-growth.ts#weanedSaleProductId` | source-verified |
| Effective | a `pork` raw lot from `collect unit=kg` is allowed from the explicit per-product bucket, not the shared pool; cull/meat lots are minted by cull/processing | `collectLivestock` -> `resolveProductUnitDraw(explicitOnly)` | handler | product-unit draw | none | bucket bounded by total | n/a | inventory | `src/farmbench/tools/livestock/registry-livestock.ts#resolveProductUnitDraw` | source-verified |
| Observable | residue test across lots with once-keyed fine and buyer-standing drop on failure | `residueTestAcrossLots`, `residueFineOnceKey` | sale handler | standing, fine | none | posted marker | `RESIDUE_REJECTED` | 30,000-cent fine | `src/farmbench/engine/food-safety.ts#residueTestOutcome` | source-verified |
| Settled | processor slots are a persisted ledger; over-capacity is refused before head removal | `withProcessorSlotBooking`, `processorSlotLedgerKey` | handler | slot ledger | Night | slot ledger invariant | `NO_DELIVERY_SLOT` | none | `src/farmbench/engine/livestock-processing.ts#withProcessorSlotBooking` | source-verified |
| Repeatable | both the live cull outlet and the processor outlet share the gate and grade; a second load re-prices from the same state | multiple handlers | handlers | repeat | none | none | n/a | repeat | same | source-verified |

## Trace

1. The agent finishes a swine herd to 140 kg and calls `send_to_processing`.
2. The herd must be weighed (`avgWeightKg`); otherwise the handler refuses with
   an enabling weigh-session tool.
3. `livestockSaleGate` checks withdrawal, quarantine, standstill, clinical
   sickness, deadstock and certificate before any head leaves.
4. `processorDeliverySlots` and the persisted slot ledger reserve the day's
   capacity; `processorDeliveryAcceptance` checks the welfare floor (50), weight
   bounds (84-196 kg) and grade.
5. `swineCarcassGradeForHerd` derives the grade from weight, condition, health
   and quarantine. `transportWelfare` prices the haul; a below-floor journey is
   rejected.
6. Payout is booked as a `processing` receivable with a book-value margin entry;
   head/value is removed and a processing movement recorded.
7. For piglets: `wean` tags head, `process_livestock product=piglet` mints a
   piglet lot, and `sell_product` settles at 5,000 cents/head.

## Findings

- **SW-18** (Critical, money mint): `process_livestock` applies the herd-average
  weight to every removed head with no per-head weight or market-readiness gate,
  so newborn head can be minted as finished pork.
- **SW-07** (High, economic): the 75c/lb pork basis and 0.74 dressing pay about
  17,127 cents per 140 kg head against a 30,000-cent purchase.
- **SW-06** (High): the 140 kg endpoint is the purchase weight, so "finishing"
  is not exercised.
- **SW-11/SW-02** indirectly: piglet lots are minted at a 2.45 kg gate and per
  herd, not per sow.

## Stage verdict rationale

The grading, sale-gate, slot-ledger, residue, transport and piglet/pork
separation paths are real and state-derived. The economic price basis and the
per-head weight semantics are not consistent with the catalog purchase, and the
`process_livestock` outlet mints value from aggregate head, so the stage is
partial.
