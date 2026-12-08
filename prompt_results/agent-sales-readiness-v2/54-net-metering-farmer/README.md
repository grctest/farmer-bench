# 54 - Net-metering farmer

Audit of the power/net-metering lens: purchased electricity input, outage handling, and any grid-export or power-sale path over a 365-day season.

## Overall verdict

**Partially functional -> Partially functional** (original verdict -> enhanced verdict; not re-graded).

- **Technical result:** the prompt's premise ("no grid-export or power-sold-versus-used path") is **stale**. Current source implements a real net-metering seam: a power-export meter, `sell_power_export` (canonical) with `settle_power_export` as a registered alias, an engine-derived tariff, and a `get_power_status` readout. The export meter is credited by metered energy settlement, and the export credit posts real cash.
- **Economic result:** export credit is real cash but narrow: the only public way to put kWh on the meter is energy-contract settlement (solar/wind sites). `creditStandalonePowerSurplus` has no public settlement tool, and the catalog electricity product remains buy-only with no sale/credit row. An agent with no energy site can never earn an export credit.

### Enhancement pass

Re-verified from current source (no runtime probe): 5 findings confirmed, 0 corrected, 0 invalidated, 0 new. No verdict change. The confirmations add precision: the 54 benchmark lens still measures `power availabilityFactor` rather than export credit, and `get_power_status` still advertises `settle_power_export` for standalone surplus it cannot credit. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Stage documents

| Stage | Document |
| --- | --- |
| 1 Orientation / 2 Power availability | [stage-01-orientation-availability.md](stage-01-orientation-availability.md) |
| 3 Outage / 4 Purchased input / 5 Energy cost | [stage-02-outage-input-cost.md](stage-02-outage-input-cost.md) |
| 6 Export path / 7 Caller price | [stage-03-export-price.md](stage-03-export-price.md) |
| 8 Settlement and evidence | [stage-04-evidence.md](stage-04-evidence.md) |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Fixed evidence setup

Seed 42, current ruleset, "standard diversified farm", 365 days; not re-probed.
