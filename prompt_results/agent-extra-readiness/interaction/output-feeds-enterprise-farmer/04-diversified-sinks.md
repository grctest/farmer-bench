# 04 — Diversified sinks

## Question

Do `convertFieldToEnergy` and `applyDigestate` actually consume field/output quantities
and post their effects once?

## Contract

- `convertFieldToEnergy` (`src/farmbench/engine/diversified-enterprises.ts`, line 823;
  tool caller `src/farmbench/tools/registry/diversification.ts`, line 263) records an
  `energyUse` seam on the field, upserts an energy site and a NAV structure, books
  capital and a 10% decommission liability behind once keys, and refuses a second
  conversion (`ALREADY_CONVERTED`). It must not mint an inventory lot.
- `settleEnergyContracts` (`diversified-enterprises.ts`, line 1061; tool caller
  `diversification.ts`, line 316, and the Night system in `src/farmbench/engine/systems.ts`)
  meters one site-year once behind `energy-settlement:` once keys; day is gated at
  `ENERGY_SETTLEMENT_DAYS = 365`; export kWh is credited to the separate power-export
  meter, not cash.
- `buildDigester` is gated on `DIGESTER_MIN_HEAD = 100` and cash. `settleBiogasRevenue`
  (`diversified-enterprises.ts`, line 1467; tool caller `diversification.ts`, line 393)
  pays flat cash once per year behind a `biogas-settlement:` once key and mints a
  `digestate` lot (`quantity = head × DIGESTATE_KG_PER_HEAD_PER_SEASON`, `value = qty × 2`).
- `applyDigestate` (`diversified-enterprises.ts`, line 1822; tool caller
  `diversification.ts`, line 428) takes the first positive `digestate` lot, consumes
  `min(lot.quantity, max(1, round(field.acres)))` through
  `consumeInventoryQuantity`, posts a `fertilizer`/`inventory` entry for consumed value,
  adds nitrogen and residue to the field, and refuses a second application on the same
  day (`ALREADY_APPLIED`).
- `byproductSaleGate` (`diversified-enterprises.ts`, line 332) refuses digestate at
  sale outlets.

## Evidence (`--seed 1`)

Probe: `probes/probe-04-diversified.seed1.ts` →
`probes/probe-04-diversified.seed1.json`.

### Field-to-energy

1. `convert_field_to_energy({technology: 'solar', fieldId: 'F-001', acres: 1})` →
   `OK`. Field now has `energyUse`, no `cropStand`; one energy site `ENERGY-0-1` and one
   structure; inventory count unchanged (0 phantom lots).
2. Re-convert → `ALREADY_CONVERTED`.
3. `settle_energy_contracts` on day 1 → `NOT_DUE` (settlement day 365).
4. Fixture clock moved to day 365 (published settlement day) → `settle_energy_contracts`
   `OK`: 17,497 kWh generated, 8,748 contracted kWh, 8,749 export kWh, revenue
   69,984 c, one ledger posting; site `lastSettledYearIndex` becomes 0.
5. Second settlement call → `ALREADY_SETTLED` with zero additional ledger postings.

### Biogas / digestate

1. `buy_livestock` (40 layers) → head 100; `build_digester` → `OK`
   (`DIGESTER-0-1`, capital 2,000,000 c).
2. `settle_biogas_revenue` → `OK`, flat cash 1,000,000 c, digestate lot
   `DIGESTATE-DIGESTER-0-1-0` 1,000 kg / 2,000 c. Second call → `ALREADY_SETTLED`.
3. Digestate sale attempts: `sell_direct` → `NOT_SELLABLE` (enabling tool
   `apply_digestate`); `sell_product` → `VALIDATION_ERROR` redirecting to `sell_spot`
   (the redirect path itself also runs `lotSettlementGuard` with the byproduct gate).
4. `apply_digestate` on `F-001` (40 acres) consumes exactly 40 kg (960 kg remain, value
   1,920 c), adds 3 kg/ha N and raises soil nitrogen from 95 to 98. Same-day retry →
   `ALREADY_APPLIED` (no second decrement).
5. Advancing one day per call, 24 further applications of 40 kg deplete the lot
   (25 total applications, 1,000 kg), with no divergence; when empty, the next day's
   call returns `INVENTORY_SHORT` (`engineCode: NO_DIGESTATE_INPUT`).

## What works

- Field-to-energy consumes the field once (via `energyUse`), adds a NAV-bearing
  structure and books once-keyed capital/decommission entries, with no phantom lot.
- Energy settlement is day-gated, once per site-year, and separates contracted cash from
  metered export kWh.
- Biogas settles once per year and mints one real digestate lot.
- Digestate is consumed against a real balance exactly once per call, is not sellable,
  and is refused after depletion.

## What is broken / missing for an AI agent

1. **`settle_biogas_revenue` has no settlement-day gate.** Probe 04 settles the full
   1,000,000 c annual payment on day 1 immediately after construction. Energy contracts
   correctly return `NOT_DUE` until day 365. The flat annual cash can therefore be
   collected before the production year exists. It is still once per year (no double
   mint), but the economic timing is inconsistent and gives the agent an immediate
   windfall. See finding F4.
2. **`get_enterprise_status.digesterStatus.enablingTool`** reports
   `settle_biogas_revenue` even when the current year is already settled; a follow-up
   call returns `ALREADY_SETTLED`. This is a minor misleading read, not a break.
3. **Applied digestate expensing:** `applyDigestate` posts `fertilizer` debit / `inventory`
   credit at consumed value while `settleBiogasRevenue` already credited `other_income`
   for the same coproduct inventory; the value moves through inventory correctly, so
   this is an accounting choice rather than a loss.

## Verdict

**Works functionally; biogas timing is the material economic defect.**

