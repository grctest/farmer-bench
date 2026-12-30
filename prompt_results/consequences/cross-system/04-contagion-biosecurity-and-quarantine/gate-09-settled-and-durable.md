# Gate 09 — Settled and durable

## Verdict

**Partial** (source-verified). Head/lot removal, sale proceeds, write-offs, evasion fines, waste duties and processor slot bookings post once under idempotency keys and flow to NAV. The dead-stock clock masks older undisposed deaths, and the waste Night inspection uses a fixed midpoint severity instead of the herd's severity-derived deadline.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | `manage_livestock action=sell`; `cull_livestock`; `process_livestock`; `send_to_processing`; `manage_livestock action=depopulate`; `husbandry_task action=dispose`; `collect_waste`; `quarantine_herd`. |
| Registration and availability predicate | Phase `M/A/E`; livestock / slot / waste preconditions. |
| Handler | `sellLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts`); `cull_livestock` (`src/farmbench/tools/registry/animal-care.ts:997`); `process_livestock` (`:1173`); `send_to_processing` (`src/farmbench/tools/registry/markets.ts:1880`); `depopulateFollowup` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:556`); `husbandry_task dispose` (`src/farmbench/tools/registry/animal-care.ts:680`). |
| Engine mutation | `removeHeadAndValue` (`src/farmbench/engine/livestock-value.ts:140`); `livestockWriteOffEntries` (`:448`); `livestockSaleBookValueEntries` (`:369`); `settleHerdBookValue` (`src/farmbench/engine/livestock.ts:377`); `postEvasionFine` (`src/farmbench/engine/livestock-sale-gate.ts:383`); `chargeWasteDuty` (`src/farmbench/engine/waste-system.ts:190`); `withProcessorSlotBooking` (`src/farmbench/engine/livestock-processing.ts:272`); `advanceWasteNightTick` (`src/farmbench/engine/waste-system.ts:487`). |
| Scheduler / Night caller | `createLivestockSystem` settles herd book value; `advanceWasteNightTick` via `src/farmbench/engine/finance/lending-night.ts:237`; `settleDueProcessing` (`src/farmbench/engine/market-system.ts`). |
| Persisted state | `finance.cashCents`; `ledger.postings`; `extendedSystems.livestockEvasionFines`; `extendedSystems.processorSlotLedger`; `programsState.applications`/`funds` (once keys); `herd.head`/`valueCents`; `inventory[].quantity`/`valueCents`. |
| Observation / alert | `activity.postings`; `HERD_ATTRITION`; `WASTE_INSPECTION` notice; `DEPOPULATION_ORDER` notice (`src/farmbench/tools/livestock/registry-livestock-followups.ts:650-670`). |
| Recovery action | `dispose`, `euthanize_livestock`, `depopulate`, `pay`/`borrow_operating_line` if cash short. |
| Buyer / disposal gate | Refusals precede any ledger/head mutation; pocket/insufficient-cash returns leave state untouched. |
| Ledger / NAV settlement | `postLedgerEntry` / `postOnceKeyedLedgerEntry` (`src/farmbench/engine/ledger.ts`); `accountBalanceCents`; `computeNav` (`src/farmbench/engine/scoring.ts`); `scoreFarmRun` (`:2060`); `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`). |
| Exact source symbols | `livestockEvasionFineOnceKey`, `postEvasionFine`, `processorSlotLedgerKey`, `withProcessorSlotBooking`, `chargeWasteDuty`, `wasteNightLiabilityAccrualCents`, `disposalClock`, `staleDisposalClock`, `disposalCompoundCharge`, `computeNav`, `assertStateInvariants`. |
| Evidence class | `source-verified` |

## Once-only and durability claims

- **Evasion fine** — `livestockEvasionFineOnceKey(movementId)` (`src/farmbench/engine/livestock-sale-gate.ts:335`) + `postOnceKeyedLedgerEntry`; `postEvasionFine` heals a dropped observation map rather than re-posting (`:390-420`). `movementFollowup` posts at movement time and `livestockSaleGate` sees the ledger once-key (`:617`).
- **Processor slot** — `processorSlotLedgerKey({processorId, yearIndex, day})` (`src/farmbench/engine/livestock-processing.ts:225`) is the booking key; `processorBookedHead` reads it; `processorDeliveryAcceptance` refuses over-capacity before any head removal; `withProcessorSlotBooking` writes the new total.
- **Waste duty** — `chargeWasteDuty` uses the caller's `onceKey` (`wasteChargeOnceKey`) and `postLedgerEntry` dedupes; `advanceWasteNightTick` stamps `waste_inspection_duty:{year}:{day}:{kind}` and per-due-date markers so a Night re-run does not double-post (`src/farmbench/engine/waste-system.ts:521-580`, `:720-745`).
- **Depopulation** — `postLedgerEntry` for indemnity and `livestockWriteOffEntries` for book value; `depopulateFollowup` forfeits indemnity when an evasion marker is present.
- **NAV** — `removeHeadAndValue` reduces head and pro-rata book value; `settleHerdBookValue` prevents a post-tick value upward overwrite; `assertStateInvariants` enforces finite/negative bounds.

## Settlement gaps

1. **Oldest-death masking** — `disposalClock` (`src/farmbench/engine/livestock-husbandry.ts:1520`) and `staleDisposalClock` (`:1604`) use `Math.max` over `remainingDeaths`, so a recent death hides an undisposed older death from `LATE_DISPOSAL_FINE_CENTS` and compounding.
2. **Deadline authority split** — `advanceWasteNightTick` uses a fixed `deadStockDeadlineHours(0.5)` (`src/farmbench/engine/waste-system.ts:689`) while `observe-views.ts:2351` and `disposalClock` use `deadStockConditionSeverity` per herd. The observation warning and the Night inspection can disagree on the deadline.
3. **Material-vector episode** has no end settlement; see Gate 05/07.

