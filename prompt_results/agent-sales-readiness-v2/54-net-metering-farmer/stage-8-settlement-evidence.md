# Stage 8 — Settlement and evidence

## Question

Does a fixed-seed 365-day year show the value actually landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Method note

No 365-day tick loop was executed (it was capped to keep the audit inside the
probe budget). The year-end settlement path was measured with the real
`settleEnergyAtYearEndNight` code by running one Night tick at tick `364*4+3`
on a seed-1 farm that had converted F-001 to solar on day 1.

## Probe (`--seed 1`)

### Energy-site settlement at day 365

- `convert_field_to_energy {fieldId: 'F-001', technology: 'solar', acres: 1}` →
  `code: OK`, `siteId: ENERGY-0-1`, `capitalCents: 900_000`,
  `annualRevenueCents: 120_000`.
- `settle_energy_contracts` on day 1 → `code: NOT_DUE`
  (`settlementDueDay: 365`).
- `settle_energy_contracts` on day 365 morning:
  `code: OK`, `kwhGenerated: 17497`, `exportKwh: 8749`,
  `revenueCents: 69984`, `cashDelta: 69984`,
  `meterAfterSettle: 8749`, `receivablesAfterSettle: 69992`
  (= 8,749 kWh × 8 c).
- `sell_power_export` → `creditCents: 69992`, `cashDelta: 69992`,
  `otherIncomeDelta: 69992`, `meterAfter: 0`. The receivable became cash.
- Immediate replay → `NOTHING_TO_SETTLE`.

### Year-end automatic Night pass (no manual call)

- Day-1 conversion + single tick at tick `364*4+3`:
  `energyNotices: ['ENERGY_AUTO_SETTLED']`, `exportMeterAfter: 0`,
  `exportedKwh: 7398`, `exportCreditTotalCents: 59184`,
  `otherIncome: 118368` (contract revenue + export credit).

## NAV and receivable evidence

`computeNav` (`src/farmbench/engine/scoring.ts:908`) adds
`powerExportQuoteCents(state).creditCents` to `receivables`, so an unsold meter
keeps its value in NAV even before cash is posted. The probe confirms
`receivablesAfterSettle` equals the export credit at the 8 c tariff.

## What works

- The meter → receivable → cash chain is real and survives a missed manual
  settlement because the year-end Night pass settles both the energy contract
  and the export meter (`systems.ts:145-200`).
- The once-key (`power-export-settlement:year:sequence`) makes the settlement
  idempotent: a replay is `NOTHING_TO_SETTLE`.

## What is broken or missing for an agent

- **The net-metering benchmark evidence lane is a proxy.**
  `src/farmbench/runner/lifecycle-drivers-environmental.ts:1484-1489` wraps the
  `54-net-metering-farmer` lens in `proxyLens(...)`: it only toggles a stored
  `availabilityFactor` and a synthetic `productId: 'electricity'` lot
  (`powerLens`, `:615-651`). It never converts a field, credits the export
  meter, or calls `sell_power_export`, so no non-proxy scored evidence for this
  persona can be produced by that lane.
- **The receivable is invisible on a virgin farm.** Because the power seam is
  absent until a generator or outage exists, `observation` reports no meter and
  no tariff; an agent has to discover `get_power_status` first (see Stage 1).

## Fix

- Replace the `proxyLens` for `54-net-metering-farmer` with a real evidence
  lane: convert F-001 to solar, call `settle_energy_contracts` at day 365,
  assert the meter/NAV receivable, then `sell_power_export` and assert cash.
- Optionally surface the tariff/meter fields in observation without a power
  seam (Stage 1 fix).

## Evidence class

`runtime-probed` (`energySettlement`, `powerExport`,
`yearEndAutoNight`) plus `source-verified` (`scoring.ts:908`,
`systems.ts:145`, `lifecycle-drivers-environmental.ts:1484`).
