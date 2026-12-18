# Gate 9 - Settled and durable

**Verdict: Partially functional.** Disposal, fines, indemnity, liabilities and NAV are integer-cent and once-keyed across duplicate hooks and replay, with one economic leak: the pollution rider cap is applied per spill and never consumed. Waste duties bypass the explicit-payable model.

## Complete trace tuple

| Tuple element | Record |
|---|---|
| Public tool/action and schema | All settling tools in gate 1. |
| Registration/availability predicate | See gate 1. |
| Handler | See gate 1. |
| Engine mutation | Ledger postings and once-keyed markers listed below. |
| Scheduler/Night caller | `covenantsNight` (`advanceWasteNightTick`), `insuranceSettlementNight`, `settlementSweepsNight`, `disposalCompoundingNight`, `advancePredationNight`. |
| Persisted state | Ledger postings with `onceKey`; `programsState.funds`/`applications`; policy `settledYear`/`settledCents`; lot removal; `disposalCompoundedMovementIds`; `processorSlotLedger`. |
| Observation/alert | Notices and financial reports read the same ledger (`buildBalanceSheetReport`, `buildCashFlowReport`). |
| Recovery action | Not applicable at settlement; see gate 7. |
| Buyer/disposal gate | Not applicable at settlement. |
| Ledger/NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry` enforces balanced postings; `#assertLedgerBalanced` also rejects duplicate `onceKey`s; `#payOrAccrue` books any shortfall as `accounts_payable`; `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation` posts a year-keyed payable; `computeNav` prices inventory/livestock/obligations. |
| Exact source symbol | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#postOnceKeyedLedgerEntry`, `#postCappedLiabilityOnce`, `#payOrAccrue`, `#assertLedgerBalanced`; `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation`, `#uncoveredObligationOnceKey`; `src/farmbench/engine/waste-system.ts#wasteChargeOnceKey`. |
| Evidence class | source-verified. |

## Once-only settlement inventory

| Obligation | Once key / guard | Replay result |
|---|---|---|
| Refused-lot disposal | `refused-lot-disposal:<lotId>` | Second call finds no lot (`NO_SUCH_LOT`) or no posting |
| Contaminated egg disposal | `contaminated-egg-disposal:<lotId>` | Lot removed; second call `NO_SUCH_LOT` |
| Expired finished good | `value-added-expired-disposal:<lotId>` | Second call `PRECONDITION_FAILED` |
| Unsafe forage disposal | `settlement:waste:unsafe-forage:<lotId>:<year>` + application stamp | No second charge in the year |
| Waste duty (inspection) | `settlement:waste:inspection-duty:<year>:<day>:<kind>` | No second charge that day |
| Notice fine | `settlement:waste:notice-fine:<year>:<day>` | No second charge that day |
| Spill penalty | `settlement:waste:spill-penalty:<spill>:<year>:<day>:<phase>` | No double post; remainder tracked in `funds` |
| Movement-evasion fine | `settlement:livestock-evasion-fine:<movementId>` plus `livestockEvasionFines` map | No second fine; map heals from the journal |
| Prevented planting | `pp_paid:<dedupe>`, `pp_claim:<policy>:<event>:<year>`, `pp_acres`, `pp_claimed:<crop>:<year>`, `pp_policy:<policy>:<year>` | Second filing `ALREADY_FILED`; settlement drops planted acres |
| Non-crop claim | `noncrop_settled:<policy>:<reference>:<year>` | Second claim `ALREADY_FILED` |
| Uncovered obligation | `settlement:uncovered:<source>:<year>` + application marker | Once per source per year |
| Donation | `donation-<year>-<day>-<neighbour>-<sourceId>` | Second gift `DUPLICATE_DONATION` |
| Processor slot | `processorSlotLedgerKey(processor, year, day)` | Capacity refuses before head removal |

`postLedgerEntry` assigns a monotonic `POST-` sequence and refuses a closed period; `assertLedgerBalanced` rejects duplicate once keys globally, so replay cannot double-post even if a domain marker were dropped.

## Gaps

**G-09a (Medium) - pollution rider cover is never consumed.** `src/farmbench/engine/waste-system.ts#pollutionLiabilityCents` computes `max(0, penalty - riderCapCents)` for every call. The rider record carries only `{active, capCents}`; no used/remaining counter exists. One premium of `10% * capCents` therefore absorbs `capCents` from every spill, and the rider never expires. Recorded as F-08-02.

**G-09b (Medium) - waste duties and Night spill penalties bypass the explicit-payable model.** `chargeWasteDuty` and the spill accrual post `fines`/`utilities` debit with a full `cash` credit through `postLedgerEntry`, not `payOrAccrue`. With insufficient cash the cash balance goes negative and the operating-line sweep finances it the next Night, so the liability is implicit rather than an `accounts_payable` row. This is the prior audit's F-08-02, still open. Recorded as F-08-05.

**G-09c (Info) - positive: donation standing and NAV.** `environmentalQualityBreakdown` neutralizes donated standing, and no donation posting credits an asset account, so a gift cannot mint NAV. **Source-verified.**
