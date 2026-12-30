# Stage 4 — Sale or payment resolution

## Scope

Verify `resolveCertificationSale` applies the welfare premium on eligible
livestock outlets, that every sale outlet enforces the same gates, and that a
caller cannot claim a premium without recorded status.

## Stage verdict

**Partially functional** (source-verified). The premium is derived from state,
gated on complete records and applied on the processor path; the outlet gate is
not uniform (**CER-13**) and the acreage cap contradicts the published basis on
livestock product sales (**CER-02**).

## Evidence matrix

| Claim | Evidence | Anchor |
|---|---|---|
| Premium is resolved only from state-derived active applications (status `certified`) | source-verified | `src/farmbench/engine/certifications.ts#activeCertifications`, `#resolveCertificationSale` |
| Welfare covers only `product_ids`; feed crops never pay | source-verified | `certificationCoversCrop` |
| Premium requires `certificationRecordsComplete` (`requireRecords: true`) | source-verified | `resolveCertificationSale` → `certificationPremiumPct` |
| Incomplete records: premium withheld (0), notice emitted, and if the seeded draw fires, suspension + 50,000c fine | source-verified | `resolveCertificationSale`; `certificationAuditDecision`; `settleCertificationFraudFines` |
| Processor delivery path (`send_to_processing`) applies the 8% to the settled payout using `CULL_PRODUCT_BY_SPECIES` product ids | source-verified | `src/farmbench/tools/registry/markets.ts` (`send_to_processing`) |
| `sell_product` livestock path applies the 8% once to the settled unit price (`settlementStageMultiplier`) | source-verified | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` |
| Milk alternate outlets (`donation`, salvage, insurance, …) withhold the premium | source-verified | `sellLivestockProduct` (`milkOutlet === 'processor'`) |
| Non-milk livestock products and direct-channel sales default `processorOutlet` to true | source-verified | `sellLivestockProduct`; `market-channels.ts#sell_direct` — **CER-13** |
| Non-processor `processorOutlet: false` withholds the premium | source-verified | `certificationPremiumPct` (`options.processorOutlet === false`) |
| Livestock premium is volume-capped at 200 units/acre/year on sales that pass `saleUnits`, despite the "not volume-capped" basis string | source-verified | `resolveCertificationSale` cap block — **CER-02** |
| Processor delivery passes no `saleUnits`, so it is uncapped | source-verified | `send_to_processing` call site |
| Cumulative cap is persisted per application/crop-year in `programsState.funds` (`cert_premium_units:<id>:<year>`) | source-verified | `certificationPremiumUnitsKey`, `#certificationPremiumUnitsUsed` |
| A caller cannot pass a premium rate: no sale tool accepts it and unknown price keys are ignored/rejected | source-verified | `markets.ts` schema (`additionalProperties: false`), `sellLivestockProduct` input handling |
| Crop sale paths (`sell_spot`, `sell_direct`, `settle_elevator`, `settle_specialty_contract`, `haul_load`) resolve through the same authority but get 0 for welfare because welfare covers no crops | source-verified | `markets-tool-sell-spot.ts`, `market-channels.ts`, `logistics.ts`, `markets-specialty.ts` |
| Sale failure paths return the pre-audit state, so a rejected sale cannot leave a suspension/fine behind | source-verified | `sellLivestockProduct` (`preAuditState` captured before `resolveCertificationSale`) |

## Full trace

- **Public tools that pay the welfare premium**:
  - `send_to_processing` (`markets.ts`, order 1880, phase `M/A/E`) — processor
    pickup, receivable booked for the certified payout.
  - `sell_product` (`markets.ts`, order 1372, phase `M/A/E`) — livestock
    product sale, including milk outlet selection.
  - `sell_direct` (`market-channels.ts`, order 499, phase `M/A/E`) — direct
    channels for livestock products.
  - Crop sale tools call the same resolver but receive 0% (no covered crop).
- **Availability predicate**: `sell_product` is livestock-gated in
  `availableToolsForState` with exceptions for apiary/processed/value-added and
  livestock-product inventory; `send_to_processing` is gated by
  `hasDomain(state, 'livestock')`; `sell_direct` is phase/state gated as a
  markets tool.
- **Dispatcher**: closed schema; alias normalization; no premium argument.
- **Handler → engine**: `resolveCertificationSale` →
  `activeCertifications` → `certificationCoversCrop` → outlet filter →
  `certificationPremiumPct(requireRecords: true)` → seeded audit on incomplete
  records → `suspendCertification`/`recordViolation`/`settleCertificationFraudFines`
  → optional cumulative-unit ledger → returns `premiumPct`, `withheldReason`,
  `prorationBasis`.
- **Settlement**: `send_to_processing` multiplies
  `settledPayoutCents * (1 + premium/100)` and books a receivable; Night
  `settleDueCollections` collects; `sellLivestockProduct` folds the premium into
  `settlementStageMultiplier` before `liveSaleSettlement`-style ledger posting.
- **Observation / alert**: `sales.certifications[].premiumPct` and
  `recordsComplete`+`enablingTool`; `welfareCertification.premiumPct`.
- **Ledger / NAV**: premium is cash/receivable revenue; the 50,000c fraud fine is
  a liability/expense; no NAV revaluation of the certification itself.

## Failure semantics

- Ineligible crop: 0% (welfare covers no crops).
- Ineligible outlet: 0% only when `processorOutlet === false` is actually passed
  (today: alternate milk outlets only).
- Incomplete records: 0% plus notice; audit may suspend and fine.
- Suspended status: `activeCertifications` excludes it, so the premium is 0
  until `reinstate_certification` (fee) or the 365-day lapse.
