# Stage 5 - Sale gates

**Verdict: Strong parity for cash outlets; alternate outlets and cash-poor fines are the weak edges.**

Live animals, raw livestock products, processed livestock, finished goods, grain and direct channels all funnel through a small set of shared gates. Execution order is deliberate: herd sale gate (clinical, standstill, quarantine, withdrawal, deadstock, certificate, maturity) → lot traceability → per-lot withdrawal → seeded residue test → settlement.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `manage_livestock action=sell` | `liveHeadSaleGateBlock` (`registry-livestock.ts:2640`) from `sellLivestock` (`:2720`) | source-verified |
| Exposed | `sell_product` (raw livestock products) | `sellLivestockProduct` (`registry-livestock-sales.ts:476`); tool entry `markets.ts:899` | source-verified |
| Exposed | `send_to_processing` | `markets.ts:1389` | source-verified |
| Exposed | processor queue | `manageProcessorQueue` (`registry-livestock-depth.ts`) via action list | source-verified |
| Exposed | grain/direct channels | `marketChannelsToolEntries` (`market-channels.ts`) with `assertLotSaleable`, `gradedLotSaleGate`, `finishedGoodSaleGate`, `lotConsumptionBlock` | source-verified |
| Executed | one authoritative animal gate | `livestockSaleGate` (`livestock-sale-gate.ts:476`) | source-verified |
| Executed | raw product gate | `livestockProductGateBlock` (`registry-livestock-sales.ts:396`) → `livestockSaleGate` per lineage/welfare herd | source-verified |
| Executed | lot withdrawal block | `livestockLotWithdrawalBlock` (`livestock-sale-gate.ts:239`) | source-verified |
| Effective | milk-specific gate | `milkOutletBlock` (`dairy-operations.ts`), unified milk block (`registry-livestock-sales.ts:946-1055`) | source-verified |
| Effective | caller price rejected | `ignoredPriceArgs` (`registry-livestock.ts:2742-2752`), `FINISHED_GOOD_PRICE_ARGS` (`markets.ts:139-147`) | source-verified |
| Effective | head/quantity integrity | `head > herd.head` validation (`registry-livestock.ts:2802`), `quantity > availableQuantity` (`registry-livestock-sales.ts:640`) | source-verified |
| Settled | processor receivable recognised then collected | `send_to_processing` schedule entry; `settleDueProcessing` (`market-system.ts:1141-1180`) posts cash/receivables once per item and removes it | source-verified |
| Settled | residue fine once-keyed | `residueFineOnceKey` (`registry-livestock-sales.ts:469`), `hasLedgerOnceKey` (`:837`) | source-verified |
| Observable | rejection codes + enabling tool | `livestockSaleEnablingTool` (`livestock-sale-gate.ts:123-144`) | source-verified |
| Recoverable | non-destructive rejections | gates run before cash/inventory moves; milk path returns `preAuditState` (`registry-livestock-sales.ts:995`, `:1036`) | source-verified |
| Runtime | one season of sales | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Clinical sickness outranks every other block | `isClinicallySick` first (`livestock-sale-gate.ts:510-519`) | source-verified |
| Quarantine outranks withdrawal | order at `:536-558` then `:653` | source-verified |
| Per-head mixed withdrawal forces explicit selection | `COHORT_MIXED_WITHDRAWAL` (`livestock-cohorts.ts:1893-1916`) | source-verified |
| Processor pickup is gated and head is removed at send | `livestockSaleGate` (`markets.ts:1478-1505`), removal (`registry-livestock-sales.ts:1425-1465`) | source-verified |
| Processor receivables settle once | due filter + ledger post + removal (`market-system.ts:1145-1180`) | source-verified |
| Grain inspection can only downgrade | `inspectionDefectReveal` (`elevator.ts:779-830`) | source-verified |
| Delivery-window misses are priced | `applyDeliveryWindowMisses` (`market-system.ts:1026`) | source-verified |
| Milk outlet gate reads persisted SCC/temp/antibiotic truth | `milkOutletBlock` inputs from settled lot and tank observation (`registry-livestock-sales.ts:968-992`) | source-verified |
| Donation outlet does not run the herd sale gate | `donate` invoke (`community.ts:1445-1452`) | source-verified |

## Gaps

- **FS-03 (Medium)** and **FS-02 (Medium)**: see [03-residue-testing.md](03-residue-testing.md) and [04-traceability.md](04-traceability.md).
- **FS-01 (High):** the aggregate withdrawal probe is lineage-blind at several outlets; per-lot probe covers only lots with lineage.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
