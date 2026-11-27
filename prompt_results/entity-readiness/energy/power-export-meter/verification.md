# Verification — power export meter

## Scope and labels

Direct reads of all non-test `lat.md/*.md`, root `README.md`/`CHANGELOG.md`, and current `src/farmbench` sources for every cited symbol. No `bun test`, full check chain, dispatcher probe or model provider. Labels: source-verified, committed-artifact (dated repo/design artifact), historical (prior packs), runtime-probed (none). No runtime success claimed.

## Symbol verification

**Present (source-verified):** POWER_EXPORT_CENTS_PER_KWH, POWER_BUY_CENTS_PER_KWH, ENERGY_GRID_EXPORT_SHARE, ENERGY_CONTRACTED_FLOOR_SHARE, creditPowerExportMeter, powerExportQuoteCents, settlePowerExport, reportGridOutage, powerAvailable, advancePowerNight, stormOutageDays, settleEnergyContracts, lienSaleGuard, get_power_status, sell_power_export, settle_power_export, settle_energy_contracts, buildObservation, runTick, postLedgerEntry, computeNav, assertStateInvariants.

**Absent or not reproduced (verified absences and stale prior claims):** a purchasable `power export` site (ENERGY_TECHNOLOGIES is only solar/wind — verified absent by design), caller-supplied kWh or price reaching `settlePowerExport` (both tools echo ignored args and pass no price), unwired lien guard (both export tools call `powerExportLienBlock` before settlement), grid-down export cash (`settlePowerExport` gates on `powerAvailable`).

## Cross-checks

- `settleEnergyContracts` credits the meter with `round(generated × 0.5)` and stamps site `lastSettledYearIndex`.

- `creditPowerExportMeter` increments integer kWh and a monotonic `exportCreditSequence`; settlement zeroes the meter and accumulates `exportedKwh`.

- `powerExportQuoteCents` prices from state/catalog tariff with integer kWh and cents; tools pass no caller price.

- `settlePowerExport` posts cash once per credit sequence and refuses duplicates with `ALREADY_SETTLED`.

- Storm outages gate export through `powerAvailable`; `GRID_DOWN` is mapped to `PRECONDITION_FAILED` at the tool boundary.

- The optional power-availability NAV bucket is documented as neutral with no producer and is not credited.

## Not established

No fixed-seed dispatcher run, no second-year measurement, no probe of a metered export settlement path, and no entity-specific profit figure. `lat check` was not run: the `lat` CLI is not on PATH here; no `lat.md/` file was modified. Committed artifacts are dated evidence, not proof of today's runtime behavior.
