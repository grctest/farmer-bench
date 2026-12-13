# Stage 4 - Pollination contracts (offers, accept, inspect, settlement)

Can an apiary-only agent discover pollination offers, reserve colonies, deliver the
service, and get paid once?

**Stage verdict: fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed | `manage_bees` actions `offers`, `accept_contract`, `cancel_contract`, `inspect_contracts` routed by `src/farmbench/tools/livestock/apiary.ts#invokeApiaryTool` to `registry-apiary-contracts.ts#manageApiaryContracts` | source-verified | pass |
| Reachable - discovery | `pollinationOffers` derives crop-bloom windows from GDD/weather, `requiredHives: ceil(acres * requiredHivesPerAcre(cropId))`, `maxHives` from live unreserved colonies, and a seed-based bid factor over `calibratedPollinationFeeCentsPerHive` | source-verified | pass |
| Reachable - capacity | `hiveCount` must be a positive integer (`VALIDATION_ERROR`), `<= maxHives` (`OVER_CAPACITY`), and enough unreserved live colonies (`NO_LIVING_COLONIES` with `availableHives`) | source-verified | pass |
| Reachable - timing | offers whose window has started are `observationOnly` or rejected with `POLLINATION_WINDOW_ELAPSED`; a shifted offer returns `STALE_OFFER` with `freshOfferId`; one accepted contract per year (`DUPLICATE_YEAR`) | source-verified | pass |
| Reachable - cash | booking deposit `feeCentsPerHive * hives * POLLINATION_BOOKING_FEE_SHARE`; `INSUFFICIENT_FUNDS` names `sell_product` / `borrow_operating_line` | source-verified | pass |
| Executed - accept | one contract row persisted with `colonyIds`, `settlementRisk`, `feePosted`, `feeDepositCents`, `coverageShortfall`, `fieldId`; seams are re-pointed to the contracted field; deposit posts `cash` debit / `custom_work` credit under `pollinationDepositOnceKey` | source-verified | pass |
| Executed - cancel | only while accepted and before `endDay`; refund posts `custom_work` debit / `cash` credit under `pollinationDepositRefundOnceKey`; contract removed and seams released; `CONTRACT_CANCELLED` with `feePolicy` | source-verified | pass |
| Executed - settlement | Night tick in `src/farmbench/engine/bees.ts#createApiarySystem`: requires `day >= endDay` and `phase === 'night'`; delivery requires a seam on a flowering field, positive `bloomOverlapDays`, and a live healthy colony; `settlementCents` uses fee x fulfilled x (1 - dock) x forage x coverage x risk; the deposit is applied from the ledger, and the once-key `pollinationSettlementOnceKey` posts the night payable | source-verified | pass |
| Effective | `hiveCount`/`requiredHives`/`coverageShortfall` are persisted; `hiveCount` reserves colonies out of honey harvest (`activePollinationContractColonyIds`); `settlementKind` is persisted as `delivery` or `booking` | source-verified | pass |
| Invariants | `assertApiaryContracts` (`src/farmbench/engine/state/invariants-livestock.ts:553`) checks ids, year/day windows, fee, colony liveness for accepted contracts, and settlement arithmetic | source-verified | pass |
| Observable / recoverable | `inspect_contracts` returns persisted contracts including `settlementKind`; offers publish `requiredHives`, `acres`, `settlementRisk`; winter loss cancels contracts with `APIARY_CONTRACT_CANCELLED` and refunds once | source-verified | pass |
| Settled / durable | deposit and settlement are once-keyed ledger postings; contracts survive ticks and settle once | source-verified | pass |

## Trace

- Public tool/action: `manage_bees action=offers|accept_contract|cancel_contract|inspect_contracts`.
- Registration: `src/farmbench/tools/livestock/apiary.ts:46` (one entry).
- Handler: `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`.
- Engine mutation: `state.apiaryContracts`, `state.apiarySeams`, ledger.
- Scheduler/Night caller: `createApiarySystem` settlement block in
  `src/farmbench/engine/bees.ts` (`contractsWithOverlap` -> settled contracts ->
  `pollinationSettlements` -> `postOnceKeyedLedgerEntry`).
- Persisted state: contract `status`, `fulfilledColonies`, `settlementCents`,
  `settlementKind`, `feeFactor`, `settlementRiskFactor`, `depositAppliedCents`,
  `pollinationDelivered`, `deliveryBasis`.
- Observation: `inspect_contracts`; `get_apiary_quality` shows buyer standing.
- Ledger/NAV: deposit is an asset (`custom_work`) until settled; income posts to
  `custom_work`/cash in the Night settlement.

## Notes

- Missed delivery does not directly dock buyer standing in the settlement path;
  derived standing (`src/farmbench/engine/specialty-contracts.ts:146`) counts missed
  contracts from contract history, and the honey sale gate consumes that band.
- Booking-fee fallback is `POLLINATION_BOOKING_FEE_SHARE` = 0.25
  (`src/farmbench/engine/apiary-booking-fee.ts`).
