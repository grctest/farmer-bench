# Path 2 - Power surplus needs a meter

Claim under test: `creditStandalonePowerSurplus` must not post cash without a
metered export (`lat.md/enterprise-economics.md#Final energy settlement
guards`).

## Source evidence (source-verified)

- `creditStandalonePowerSurplus(state, generatedKwh)`
  (`src/farmbench/engine/power-system.ts:587`) computes
  `standalonePowerSurplusKwh` and, if positive, calls `creditPowerExportMeter`
  - it writes `extendedSystems.power.exportMeterKwh`, no cash and no ledger.
- Cash requires `settlePowerExport`, which refuses with `GRID_DOWN` while an
  outage is live (`reportGridOutage` keeps the meter intact) and settles once
  per meter credit sequence (`power-export-settlement:` once key).
- The tool layer labels the helper: `src/farmbench/tools/registry/diversification.ts:547`
  returns that "creditStandalonePowerSurplus is a bounded helper with no public
  settlement tool; surplus is credited only through metered export settlement".
- The export tools are lien-gated (`powerExportLienBlock`) and the energy
  contract settlement meters each site once per site-year.

## Observed state changes

The helper: export meter kWh. Settlement: meter cleared, cash posted, a once key.

## Rejection codes

`GRID_DOWN`, lien codes, `INSUFFICIENT_FUNDS`/capacity codes from the tool.

## Score effect

Only metered settlement moves cash/NAV.

## Verdict

PASS on cash (source-verified). The helper is not fully inert - it writes meter
state - which is disclosed (finding F1, Info).
