# Stage 4 — Conversion

This stage asks whether converting a field to energy is a real state change and whether sunlight changes the energy output. Conversion is genuinely functional — it charges capital, books a decommission liability, records an `EnergySite`, adds a NAV-bearing structure, and stops crop development — but the "capacity" it creates is only `acres`, and the annual revenue it locks in is a flat per-acre constant from `ENERGY_ECONOMICS`. No radiation, insolation, panel efficiency, or weather ever enters the calculation.

## What works

- `convertFieldToEnergy` (`src/farmbench/engine/diversified-enterprises.ts:352-479`) is reachable through the `convert_field_to_energy` tool (`src/farmbench/tools/registry/diversification.ts:69-100`, phase M/A/E). The fallback schema exposes `technology`, `fieldId` and `field_id` (`tools/input-schema-fallbacks.json`), so a provider caller can actually supply the arguments. [[lat.md/tool-domains#Schema fallbacks]]
- The handler validates inputs honestly: unknown technology → `VALIDATION_ERROR`, unknown field → `UNKNOWN_FIELD`, a standing crop → `FIELD_HAS_CROP` with `enablingTool: 'terminate_crop'`, an existing site → `ALREADY_CONVERTED`, record cap → `RECORD_CAP_EXCEEDED`, cash shortfall → `INSUFFICIENT_FUNDS` (`diversified-enterprises.ts:358-380`; `diversification.ts:77-98`). [[lat.md/error-model#Tool result codes]]
- It mutates real, balanced state: capital is debited to `equipment` and credited from `cash` (`:387-395`), a 10% decommission liability is debited to `losses` and credited to `accounts_payable` (`:384-386,396-412`), `field.energyUse` is written (`:424-432`), an `EnergySite` is appended (`:455-461`), and a structure with `resaleValueCents = 60% × capital` is added (`:439-449`). `revenueCents: 0` at conversion is correct — revenue is settled later. [[lat.md/enterprise-economics#Diversified enterprises]]
- The `energyUse` seam is live: the agronomy tick skips crop development and pest pressure on energy fields (`src/farmbench/engine/agronomy.ts:541-549` and zoned path `:1176-1183`), so conversion really does take the field out of production.
- The tool result echoes `paybackYears` and `navDeltaCents` (`diversified-enterprises.ts:463-477`), so the agent is told the economic consequence of the conversion at the moment it acts.

## What is broken or missing for an AI agent

- **F-01 — conversion captures a flat contract, not a radiation-driven capacity.** `capitalCents = acres × capitalCentsPerAcre` (`:377`) and `annualRevenueCents = acres × annualRevenueCentsPerAcre` (`:381-383`) are the only computations. The `EnergySite` stores that flat number (`:413-423`). There is no `capacityKw`, no `solarMj` input, no panel performance ratio, no degradation, and no daily/annual energy meter. A converted field on a 5 MJ winter day and a 20 MJ summer day is indistinguishable to the energy ledger.
- **F-06 — the conversion is NAV-destructive within the season.** `energyNavDeltaCentsPerAcre` (`:187-202`) computes `0.6 × capital + annualRevenue − capital − 0.1 × capital` = **−330,000 c/acre (−$3,300/acre) for solar** and −500,000 c/acre for wind. Cash leaves, structures only recover 60% on the holding basis (0.30 on forced-liquidation, `scoring.ts:345`), and the decommission payable is subtracted via obligations. No amount of good agent play recovers this in 365 days; see [stage 6](stage-6-payback.md).
- **F-08 — divestiture leaves a phantom liability.** `retire_enterprise target='energy'` (`diversification.ts:296-323`) strips the structures, `field.energyUse`, and `energySites`, but posts **no** ledger entry to release the decommission `accounts_payable` or refund resale. The obligation survives while the asset disappears, silently worsening NAV after a strategic exit.
- **No capacity-sizing decision for the agent.** `technology` is the only choice; there is no panel density, tilt, storage, or grid-interconnection argument, and the fallback schema exposes no such key. The persona's "convert fields into energy capacity" becomes a binary acres-for-flat-contract swap. [[lat.md/enterprise-economics#Diversified enterprises]]

## How to fix

- Add an energy-generation seam: on conversion, store `capacityKw` derived from acres and a documented panel-density constant, plus a `performanceRatio`; add a daily/metering function `energyKwhForDay(solarMj, capacityKw, performanceRatio)` in `diversified-enterprises.ts` (or a new `energy-generation.ts`) that consumes the seeded `solarMj` from [stage 2](stage-2-radiation-signal.md).
- Replace the stored flat `annualRevenueCents` with metered revenue accumulated from `energyKwhForDay × priceCentsPerKwh`, while keeping a contracted floor if the design calls for a PPA. Make `settleEnergyContracts` settle the metered amount (see [stage 5](stage-5-settlement.md)).
- Rebalance `ENERGY_ECONOMICS` capital/revenue so a season-horizon NAV delta can be non-negative, or export the payback beyond one year honestly in the tool result and score (currently `paybackYears` is returned but no scenario accounts for it).
- In `retire_enterprise target='energy'`, post a balanced ledger entry that releases the decommission payable and reverses the structure resale, and add a regression test asserting obligations do not survive divestiture.

## Evidence

Source-verified: `diversified-enterprises.ts:352-479` (esp. `:358-380,381-386,387-412,413-432,439-477`); `diversification.ts:69-100,296-323`; `agronomy.ts:541-549,1176-1183`; `scoring.ts:191-193,345,366`; `input-schema-fallbacks.json`; `weather.ts:128`. Runtime probe unavailable (environment EIO), see folder README.
