# Findings and fixes

Ranked per the prompt rubric. Each finding names the exact owner symbol, a fix and a positive/negative regression scenario.

## SB-1 (M-64-2) — High (prior audit: Medium) — Refuge gate is permanently dormant
- **Owner:** `src/farmbench/engine/input-market.ts#refugeRequirementForSeedProduct` (line 1167) feeding `#refugeOrderGate` (line 1253) and `#seedOrderRefugeCheck` (line 329).
- **Evidence (source-verified):** the requirement is returned only when a signed specialty contract's programme documents match `/refuge/i`. Every `documents` array in `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` was read; none contains a refuge record. Both gates therefore short-circuit to `OK`/`checked:false`.
- **Why it matters for this persona:** refuge compliance is the persona's whole edge. A trait-seed order and a 0%-refuge planting are currently accepted by the engine.
- **Fix:** either add a `refuge_record` document to the trait-crop programme terms (corn/soy) in `SPECIALTY_PROGRAMME_TERMS`, or better, derive the requirement from the seed product's trait metadata (e.g. `InputProduct` trait flag) in `refugeRequirementForSeedProduct` so it does not depend on prose in a document list. Keep `REFUGE_REQUIRED_PCT` from `specialty-contracts.ts` as the single share authority.
- **Positive regression:** signed trait-corn contract, order with `refugeAcres`/`refugeTotalAcres` at 25% → `order_input` OK, `refugeChecked: true`, `refugeCompliant: true`; planting the same seed with persisted refuge at 25% → work order OK.
- **Negative regression:** same contract with 10% attested refuge → `order_input` (and planting) reject with `REFUGE_SHORTFALL`, `enablingTool: order_input`, no ledger posting, state unchanged.

## SB-2 (M-64-3) — Medium — Planting-side refuge check unreachable
- **Owner:** `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` (line 1557).
- **Evidence (source-verified):** the check is entered on `refugePolicy === 'strict'` or a signed requirement, but strict mode delegates to `seedOrderRefugeCheck`, which re-enters the same dormant requirement and returns `checked: false` with no code. So even an explicit strict policy cannot produce a refusal.
- **Fix:** once SB-1 activates the requirement, keep the strict-policy branch but make `seedOrderRefugeCheck` evaluate the attested/persisted share against `REQUIRED_REFUGE_PCT` whenever the product is a trait seed (not only when a contract document happens to list refuge). Echo `ignoredArgs` consistently between order and planting.
- **Positive regression:** strict policy + 30% refuge → planting proceeds and `stewardshipAuditPassed` is persisted.
- **Negative regression:** strict policy + no refuge evidence → `REFUGE_REQUIRED`, proposal rolled back, no seed consumed.

## SB-3 — Low — `supplierOrderFill` has no live caller
- **Owner:** `src/farmbench/engine/input-market.ts#supplierOrderFill` (line 144); the live order path uses `#inputAvailability` (line 176) inside `#placeInputOrder`.
- **Evidence (source-verified):** repository-wide search finds `supplierOrderFill` only in its own module, public re-exports and `tests/unit/engine/input-macro-stockout.test.ts`. `placeInputOrder` computes `stocked` with `inputAvailability`.
- **Impact:** two different stock-out formulas; the reputation-shaped one is live, the stock/availability one is dead. An agent reading docs that cite `supplierOrderFill` may expect `PARTIAL_FILL`/`STOCK_OUT` from a supplier stock position that is not consulted.
- **Fix:** either route `placeInputOrder` through `supplierOrderFill` (using the clamped persisted stock and shock availability) or remove the export and its doc references.
- **Positive regression:** order above persisted stock → `PARTIAL_FILL` with `fulfilledQuantity === stock`.
- **Negative regression:** caller-supplied `supplierStockUnits` with no persisted stock → ignored and echoed, fill unchanged.

## SB-4 (IB-04/F-03) — Low — Energy leg of macro coupling is inert
- **Owner:** `src/farmbench/engine/input-market.ts#macroCouplingReadout` (line 68) and `#macroAdjustedUnitPriceCents` (line 118, `energyMovePct` default 0).
- **Evidence (source-verified):** no caller supplies a non-zero energy move; the readout hardcodes `energyMovePct: 0`. Diesel's 0.6 energy beta and fertilizer's 0.25 therefore never move a quote.
- **Fix:** publish an energy-index move from the market/power state (or CHANGELOG-document the leg as deliberately zero) and thread it through both the quote and the readout.
- **Positive regression:** an energy-index move of +10% raises a diesel quote by ~6% and the readout reports `energyMovePct: 10`.
- **Negative regression:** zero move leaves the quote byte-identical.

## SB-5 — Low — `input_delivery` is not on the payable wall
- **Owner:** `src/farmbench/engine/finance/obligations-night.ts#PAYABLE_SCHEDULED_KINDS` (line 52).
- **Evidence (source-verified):** the set is `contractor_booking`, `lease_payment`, `coop_capital_call`, `CROP_SHARE_KIND`; `input_delivery` is absent, so `upcomingObligationItems` skips it.
- **Nuance:** the order is prepaid, so it is not a payable; the committed exposure is instead reported by `inputOrdersInTransitCents`. Reported as prior F-07 for completeness rather than as a cash-risk defect.
- **Fix:** either add a labelled non-payable "prepaid in transit" row to the obligations view, or close F-07 as by-design in the docs.
- **Positive regression:** a pending diesel order appears as an in-transit row and does not inflate `totalCents` payables.
- **Negative regression:** a lease payment still appears as payable.

## Resolved re-verified in current source
- M-64-1: `src/farmbench/engine/systems.ts#catalogSystemOptions` line 104 creates the supply-shock system (realism_v1 or positive shock multiplier).
- SS-01: seed is consumed once at work-order binding (`consumeSeedInventoryForPlantOrder` from `runScheduler`).
- SS-04: order pricing/fill is engine-derived (caller stock and price keys ignored).
