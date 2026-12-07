# Stage 3 — Field-to-energy

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

Tools: `convert_field_to_energy`, `settle_energy_contracts`, `sell_power_export` (canonical) / `settle_power_export` (alias).

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Conversion schema | `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` (200-228) | source-verified | Hand-written schema admits `technology` + `fieldId/field_id`. |
| Field eligibility | `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` (580-596) | source-verified | `UNKNOWN_FIELD`, `FIELD_HAS_CROP` (`terminate_crop`), `ALREADY_CONVERTED`, site cap. |
| Capital + structure + NAV | same (619-698) | source-verified | Equipment debit / cash credit; structure with resale value. |
| Decommission payable | same (628-644) | source-verified | `losses` debit / `accounts_payable` credit. |
| Annual settlement | `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` (766+) | source-verified | Once per site per year; weather-derived solar/wind inputs from state. |
| Power export quote | `src/farmbench/engine/power-system.ts#powerExportQuoteCents` (575) | source-verified | Meter truth, engine tariff. |
| Power export settle | `src/farmbench/engine/power-system.ts#settlePowerExport` (598) | source-verified | Single settlement engine for both names. |
| Caller price/quantity ignored | `settlePowerExportTool` (100-118) `ignoredArgs = ['priceCents','tariffCentsPerKwh','exportKwh']` | source-verified | Caller cannot set economics. |
| Alias/canonical | registry (300-320), `marker` (111-113) | source-verified | Same handler, marker `aliasOf`/`canonicalTool`. |
| Lien gate | `powerExportLienBlock` (83-96) | source-verified | Meter + each site id checked. |

## Trace

- Exposed: one entry per name; both share `settlePowerExportTool`.
- Reachable: empty field, cash (or operating line with `enablingTool: borrow_operating_line`).
- Executed: conversion mutates field `energyUse`, structures, sites, ledger.
- Effective: agronomy stops on an energy field (see stage 6); revenue is weather/meter based.
- Observable: payback, NAV delta, liability totals in result data.
- Settled: annual keys prevent double settlement.
- **Drift (Low):** on an empty meter the alias returns `NOTHING_TO_SETTLE` while the
  canonical name returns `NO_POWER_EXPORT` (lines 134-139).

## Verdict

**Fully functional (source-supported).** Conversion and export settlement are state-derived and caller-proof; the alias/canonical pair is a re-verified non-finding for double settlement. Runtime not re-probed.
