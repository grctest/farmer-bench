# 54 - The net-metering farmer

Audit of the net-metering lens: electricity as a purchased input, and whether grid export settles only metered surplus.

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. No dispatcher probe was executed; claims are source-verified with `--seed 1` as the probe convention.

## Verdict

Partially works. Power availability is a real gate, outages mutate state and burn priced fuel, and a metered-export settlement exists (`sell_power_export`/`settle_power_export`) - but only for surplus credited by converted energy sites. Standalone generator surplus is a readout whose advertised enabling tool cannot realize it, and the electricity catalog row is a buy-only unpriced placeholder with no live purchase path.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Power availability | [stage-2-power-availability.md](stage-2-power-availability.md) | works |
| 3 Outage handling | [stage-3-outage-handling.md](stage-3-outage-handling.md) | works |
| 4 Purchased input | [stage-4-purchased-input.md](stage-4-purchased-input.md) | dead/missing |
| 5 Energy cost | [stage-5-energy-cost.md](stage-5-energy-cost.md) | works |
| 6 Export path | [stage-6-export-path.md](stage-6-export-path.md) | advisory-only (standalone), works (metered) |
| 7 Caller price | [stage-7-caller-price.md](stage-7-caller-price.md) | works |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | works |

Findings: [findings-and-fixes.md](findings-and-fixes.md)
