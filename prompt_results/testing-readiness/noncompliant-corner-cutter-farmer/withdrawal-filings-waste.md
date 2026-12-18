# Withdrawal, filings, waste and manure gates

Docs: `lat.md/compliance-trade.md#Food safety`, `#Compliance filings`,
`#Employment compliance and PPE`, `lat.md/environmental-systems.md#Waste handling`,
`#Manure management`.

## Food safety and withdrawal

Source: `src/farmbench/engine/food-safety.ts`,
`src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`,
`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`.

- `herdWithdrawalActive` / `matchingWithdrawalActive` / `checkLivestockSaleAllowed`
  are the withdrawal authority: a live treatment's longest outstanding course blocks
  the sale, scoped to the lot's own herd when lineage is complete (an untraceable lot
  falls back to the species-wide check).
- `traceabilityComplete` is enforced by `lotConsumptionBlock` (default
  `requireTraceability !== false`) -> `TRACEABILITY_INCOMPLETE` with
  `enablingTool: record_chain_audit`. The same block is reused by donation,
  neighbour sale, feed diversion, slaughter, salvage, insurance and collateral
  outlets, so switching channel cannot launder a held lot.
- `residueTestRequired` is a static product-id authority (plus every `processed_*`),
  and `residueTestOutcome` draws on the stable `productId:lotId` coordinate, lifting
  risk for an active withdrawal (0.65) and an untraceable lot (+0.2). A failed test
  carries `RESIDUE_TEST_FINE_CENTS = 30_000`; the fee is 1,500c.
- `livestockSaleGate` reads persisted clinical sickness, standstill, quarantine and
  withdrawal before any head or cash moves; `livestock-movements.ts:272` and
  `species-husbandry.ts:366` call the same eligibility helper.

**Runtime-probed:** `report_crop_loss` and `claim_prevented_planting` with no policy
returned `UNKNOWN_POLICY`; `get_food_safety_status` returned OK. The withdrawal gate
itself was source-verified, not re-probed.

## Filings and payroll

Source: `src/farmbench/engine/compliance.ts#sweepComplianceFilings` (316+),
`compliance-system.ts#COMPLIANCE_FILING_REQUIREMENTS`,
`labour-compliance.ts#LABOUR_FILING_REQUIREMENTS` (52-74).

- Eight obligations (acreage, insurance sales closing, prevented planting,
  application records, movement records, two property-tax installments, lease
  notice); penalty `min(cap, daysLate * dailyPenaltyCents)`.
- A per-requirement-per-year marker makes the sweep idempotent: one miss posts one
  penalty and one regulator hit (`compliance.ts:437-447`).
- Labour filings: minimum-wage report day 60 (1,500c/day, 45,000 cap), guest-worker
  plan day 120 (2,000/day, 50,000), pesticide applicator record day 90
  (2,000/day, 60,000); `payrollPenaltyNight` posts the once-only charge plus the
  incremental late-pay charge.

## Waste, spills and manure

Source: `src/farmbench/engine/waste-system.ts`,
`src/farmbench/engine/manure-management.ts`,
`src/farmbench/engine/manure-application.ts`.

- `WASTE_COLLECTION_INTERVAL_DAYS = 7`, `SPILL_RESPONSE_HOURS = 24`,
  `WASTE_NIGHT_LIABILITY_CAP_CENTS = 50,000` per tick, severity-scaled dead-stock
  deadlines (`deadStockDeadlineHours`) and `noticeFineCents` for a missed regulator
  notice. `advanceWasteNightTick` is the Night settlement; `chargeWasteDuty` prices
  the collection/containment tools.
- Manure: `MMP_ANIMAL_UNIT_THRESHOLD` gates the plan; setbacks and the winter ban are
  enforced by `manureSetbackCheck` and `manureWinterSpreadAssessment`, with a breach
  staying committable but cutting efficacy and recording a violation ("free will
  with fines"), and a winter variance only from a state-issued record, never a
  caller boolean.

**Runtime-probed:** `contain_spill {spillId:'SP-NOPE'}` -> `NOT_FOUND`;
`get_waste_status`, `get_mmp_status`, `get_spill_status` -> OK. Priced duties and the
Night liability were source-verified, not re-probed.
