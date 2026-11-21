# Stage 1 — Orientation

**Agent goal:** learn what contract offers exist, what a specialty programme demands, what seed SKUs/refuge rules apply, what the crop guide says, and what the observation actually surfaces about contracts and deadlines.

**Intended behavior:** `lat.md/marketing-channels#Marketing channels#Specialty contracts` (premiums buy cleanout/isolation/tolerance compliance); `lat.md/compliance-trade#Compliance and trade integrity#Specialty contracts and identity preservation` (downgrades, licence fines, stewardship audit); `lat.md/tool-catalog#Tool catalog#Markets and logistics` and `#Info, compliance, and systems` (specialty-market and profit-lever tools); `lat.md/tools#Tools#Observations` (compact observation, `pendingInputs`, opportunity list).

## What works now

- All orientation reads are reachable in the morning phase on seed `1` (probe): `get_specialty_terms`, `get_market_offers`, `get_crop_guide`, `get_profit_levers`, `get_observation`.
- `get_specialty_terms({programmeId:'malting_barley'})` returns the full programme text: `documents` (`approved_seed_sku`, `isolation_record`, `cleanout_log`, `off_type_sample`, `malting_spec`), premium text, obligations and traps from `SPECIALTY_PROGRAMME_TERMS` (`src/farmbench/engine/specialty-contracts.ts:313-377`; tool at `src/farmbench/tools/registry/markets-specialty.ts:42-84`). With no id it lists the five programme ids.
- `get_crop_guide({crop:'barley'})` returns `gddTarget:1100`, stage/zone/intercrop guidance (probe).
- `get_profit_levers` now contains a `specialty_sale` lever pointing at `settle_specialty_contract` (`src/farmbench/engine/profit-opportunities.ts:41-45`) — v1 stage1 F1 is fixed at the catalog level.
- Contract delivery and payment deadlines are projected into `buildObservation` as `contract_delivery`/`contract_payment` (`src/farmbench/engine/observe.ts:1292-1317`) — v1 F8/F10 deadline half is fixed.
- `get_contractor_rate` is reachable and returns a real quote (probe: 5500c from `baseCents:4000, remainingCapacityPct:50`).

## What is broken or missing now

1. **The specialty lever is gated on the wrong lot prefix (NEW, probe).** `opportunityAvailable` returns `state.inventory.some((lot) => lot.id.startsWith('VAL-LOT-'))` for `specialty_sale` (`src/farmbench/engine/profit-opportunities.ts:158-159`), but that prefix is emitted only by the value-added processor (`src/farmbench/engine/value-added-processing.ts:320`); grain harvest lots are `L-<order.id>` (`src/farmbench/engine/crop-completion.ts:905`). Probe: `get_profit_levers` omitted `specialty_sale` with a real `L-*` barley lot and included it only with a synthetic `VAL-LOT-*`. **Fix:** gate on a specialty programme marker (`programmeId`/`contractId` on the lot, or `productId:'barley' && grade === 'malting'`) and add a regression test for an `L-*` barley lot.
2. **Paperwork rows are still unactionable.** `SPECIALTY_CONTRACT_DOC_ROWS` (`src/farmbench/tools/registry/observe.ts:113-131`, surfaced at `:1367`) names the five documents, but grep finds `approved_seed_sku` only in `observe.ts` and `specialty-contracts.ts:318,340,361,382`. There is no filing tool and no state seam. **Fix:** add `file_specialty_document` backed by a programme seam (see [stage 2](stage-2-contracting.md)).
3. **No agent-facing refuge/SKU catalogue.** `REFUGE_REQUIRED_PCT = 0.2` lives only in `src/farmbench/engine/specialty-contracts.ts:186`; `get_crop_guide` and `get_market_offers` publish no approved SKU set or refuge share. **Fix:** surface `refugePct`, `approvedSkus`, `tolerancePct` and `cleanoutHoursRequired` through `get_specialty_terms` and `get_market_offers.specialtyContractDocs`.
4. **Cleanout/refuge/audit deadlines are not modelled at all.** Only forward contract deadlines reach `DeadlineObservation` (`src/farmbench/engine/observe.ts:1292-1317`); cleanout/refuge/tolerance/audit have no due dates. **Fix:** add programme obligation deadlines when `sign_specialty_contract` is introduced.
5. **Rejection codes still lack recovery guidance.** Specialty failures return `reason` and `settlementCents:0` with no `enablingTool` (`src/farmbench/tools/registry/markets-specialty.ts:106-114,294-307`), unlike the work-order path (`src/farmbench/tools/registry-work-orders.ts:217`). **Fix:** attach `enablingTool:'get_specialty_terms'` plus expected spec ranges.

## Recommended opening sequence

Batch reads: `get_observation`, `get_market_offers`, `get_specialty_terms` (all programmes), `get_crop_guide({crop:'barley'})`, `get_machinery_status`, `get_profit_levers`. Reads consume rounds; use `invokeBatch` where the provider supports it. Note that the specialty lever will not appear until it is gated correctly (finding F-08).
