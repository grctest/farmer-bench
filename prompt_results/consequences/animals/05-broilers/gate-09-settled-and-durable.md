# Gate 9 — Settled and durable

**Verdict: PASS (with the F-03 gating caveat on `rehome_livestock`).** Head removal,
carcass lot provenance, processing receivables, disposal/indemnity postings and NAV
each settle once under integer cents and survive replay because every write is either
guarded by a once-key or driven from persisted state.

## Trace tuple

| Field | Value |
|---|---|
| Public tool / action + schema | `send_to_processing`; `sell_product`; `cull_livestock`; `manage_livestock action=depopulate`; `manage_predation action=dispose`; `manage_livestock action=clean_incident`; `close_period`/`get_balance_sheet` for reporting |
| Registration / availability predicate | `removeHeadAndValue` refuses invalid head (`RangeError`); `depopulate` needs an active reportable standstill and explicit head; once-keys on ledger |
| Handler | `send_to_processing`, `sellLivestockProduct`, `animalCare` process path, `depopulateFollowup`, `chooseDisposalMethod`, `cleanIncidentLivestock`, `advanceDisposalCompounding` |
| Engine mutation | `removeHeadAndValue` writes down `valueCents` proportionally and apportions `poultryCycle.batches[].birdCount`; `scheduled` row; `inventory` lot; `ledger`; `finance.cashCents` derived from ledger |
| Scheduler / Night caller | `settleDueProcessing` settles the pickup receivable on the due day; `advanceDisposalCompounding` (finance night) charges stale dead stock once per movement per night via `disposalCompoundedMovementIds`; `advanceProcessingNight` |
| Persisted state | `ledger`, `scheduled` (`amountCents`, `missedPickupCents`, `sourceHerdId`, `headAlreadyRemoved`), `inventory` (`quantity`, `valueCents`, `grade`, `processingQuality`, `sourceHerdId`, `headAlreadyRemoved`), `extendedSystems.{processorSlotLedger, processorDeliveryUsage, disposalCompoundedMovementIds}`, `movements` |
| Observation / alert | `payoutCents`, `missedPickupCents`, `bookedReceivableCents`, `removedValueCents`, `remainingToday` on the tool response; `get_balance_sheet`, `get_cash_flow_statement`, `get_nav_breakdown` |
| Recovery action | disposal via `manage_predation action=dispose` or `lotConsumptionBlock` disposal |
| Buyer / disposal gate | every outlet returns before `removeHeadAndValue` when refused; a refused lot disposal posts `lotDisposalCostCents` (floor 2500, cap 50 000, 5/unit) |
| Ledger / NAV settlement | `livestockSaleBookValueEntries` (receivable vs removed book value), `livestockWriteOffEntries` (death/indemnity), `postLedgerEntry`, `computeNav` (herd value + inventory + structures + cash), `forcedLiquidationNav` |
| Exact source symbol | `removeHeadAndValue` (`livestock-value.ts`), `livestockSaleBookValueEntries`/`livestockWriteOffEntries` (`livestock-value.ts`), `processedLotProvenance` (`livestock-value.ts`), `postLedgerEntry` (`ledger.ts`), `processorPickupFromSale` (`livestock-processing.ts`), `settleDueProcessing` (`market-system.ts`), `advanceDisposalCompounding` (`livestock-husbandry.ts`), `depopulationPlan`/`DEPOPULATION_INDEMNITY_RATE` (`livestock-reportable.ts`), `computeNav`/`forcedLiquidationNav`/`scoreFarmRun` (`scoring.ts`) |
| Evidence class | source-verified |

## Invariants

- **Head removal** happens once per accepted order: `removeHeadAndValue` clamps to
  current head and re-derives `poultryCycle.batches[].birdCount` by deterministic
  apportionment so a partial delivery cannot leave phantom birds; an emptied
  registered flock keeps its zero-head row so the incubator survives.
- **Provenance**: a `meat-chicken` inventory lot carries `processingQuality`, `grade`,
  `sourceHerdId` and `headAlreadyRemoved`; `sellLivestockProduct` re-derives the grade
  from `processingQuality` and never trusts a lot label above it; a later sale cannot
  remove live head twice.
- **Receivables**: `send_to_processing` books the full claim (`fullCertifiedPayoutCents`)
  and stamps `missedPickupCents`; Night writes the shortfall off once under
  `PROCESSING-MISSED-PICKUP:${item.id}`.
- **Disposal charge**: `disposalCompoundCharge` is keyed by death movement per night
  (`...@clockOrdinal`) plus a herd high-water; a Night re-run is idempotent.
- **Indemnity**: `depopulationPlan` pays `50%` of removed book value; an unreported
  movement evasion zeroes the indemnity (`evasion === null ? plan.indemnityCents : 0`)
  and the evasion fine (`UNREPORTED_MOVEMENT_EVASION_FINE_CENTS`) is posted once via
  `postEvasionFine` / `livestockEvasionFines`.
- **NAV**: `computeNav` adds remaining herd `valueCents`, inventory lots (including
  `meat-chicken`) and cash/structures; `forcedLiquidationNav` re-values live heads at
  the cull curve; the score reconciles both marks (`scoreFarmRun`).
- **Replay:** `invokeTool` idempotency key is content-hash based; duplicate processing
  calls with the same arguments at the same phase/round replay the cached result.
- **Exception (F-03):** `rehome_livestock` is the one head-removing outlet that does
  not consult `livestockSaleGate`; its write-off and fee still post once, but the gate
  invariant does not hold for that path.
