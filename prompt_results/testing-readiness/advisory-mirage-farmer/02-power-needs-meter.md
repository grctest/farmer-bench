# Path 2 - Power surplus needs a meter

Claim under test: `creditStandalonePowerSurplus` must not post cash without a
metered export (`lat.md/enterprise-economics.md#Final energy settlement guards`).

## Source evidence (source-verified)

- `src/farmbench/engine/power-system.ts#creditStandalonePowerSurplus` computes
  `standalonePowerSurplusKwh` (bounded by installed capacity x 24, grid up) and
  calls `creditPowerExportMeter`; it writes `extendedSystems.power.exportMeterKwh`
  and posts no cash or ledger entry.
- Cash requires `settlePowerExport`: it refuses with `GRID_DOWN` while an outage
  is live (the meter stays intact), and settles once per meter credit sequence
  through `powerExportSettlementOnceKey`.
- The tool layer discloses the helper's status: `src/farmbench/tools/registry/diversification.ts:547`
  says it is a bounded helper with no public settlement tool and that surplus is
  credited only through metered export settlement. The export tools are
  lien-gated (`powerExportLienBlock`), and energy contracts meter each site once
  per site-year.

## Runtime probe (runtime-probed, seed 1)

`get_power_status` returned `standaloneSurplus: null`, `exportQuote:
{exportableKwh: 0, tariffCentsPerKwh: 8, buyCentsPerKwh: 8, creditCents: 0}`,
generator 0 kW and `available: true` - no surplus is credited without a meter
balance, and no cash moved.

## Observed state changes

The helper: export meter kWh. Settlement: meter cleared, cash posted, once key.

## Rejection codes

`GRID_DOWN`, lien codes, capacity/funds codes from the tool.

## Score effect

Only metered settlement moves cash/NAV.

## Verdict

PASS on cash (source-verified + runtime-probed). The helper is not fully inert -
it writes meter state - which is disclosed (F1, Low).
