# Net-metering farmer audit (prompt 54)

Audit of FarmBench's power-sale/net-metering path under one narrow sales lens: can an AI agent playing a 365-day season see power state, buy electricity, carry an outage, and ever receive a receivable/credit for power exported to the grid?

This run is **source-only** per the re-run rules: no app, dispatcher probe, or live model provider was run, so runtime lines are marked *not re-probed*. Every finding cites a file/symbol pair and its live-caller chain.

## Verdict

**Works with findings.** Net metering is implemented in the current tree: solar/wind generation is metered once per site-year, half the metered kWh is credited to a state-owned export meter, and `sell_power_export` (alias `settle_power_export`) cashes it at an engine-derived tariff into `cash`/`other_income` behind a ledger once key. The prompt's original premise (no grid-export path at all) no longer holds. Residual gaps are catalog/surface issues, not an absent settlement engine.

Severity counts: **0 high, 3 medium, 3 low** (plus 2 informational notes).

## Stage documents

| Stage | Document | Result |
| --- | --- | --- |
| 1 Orientation | [stage-01-orientation.md](stage-01-orientation.md) | Power state and export quote are surfaced; export slice hidden while the meter is empty |
| 2 Power availability | [stage-02-power-availability.md](stage-02-power-availability.md) | Gates automation, security, herd work and stewardship; not manual irrigation |
| 3 Outage handling | [stage-03-outage-handling.md](stage-03-outage-handling.md) | Real state mutation and fuel cost; self-reported outage tool is unvalidated |
| 4 Purchased input | [stage-04-purchased-input.md](stage-04-purchased-input.md) | Electricity catalog row is buy-capable only with a foreign supplier and has no consumer/sale |
| 5 Energy cost | [stage-05-energy-cost.md](stage-05-energy-cost.md) | Pumping posts a real utilities/cash expense at the water-right tariff |
| 6 Export path | [stage-06-export-path.md](stage-06-export-path.md) | Metered export tools exist; only reachable from converted energy sites |
| 7 Caller price | [stage-07-caller-price.md](stage-07-caller-price.md) | Engine quote wins; caller price/kWh silently ignored rather than refused |
| 8 Settlement and evidence | [stage-08-settlement-evidence.md](stage-08-settlement-evidence.md) | Once-keyed ledger settlement; fixed-seed run not re-probed in this batch |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings with exact file/symbol fixes
- [verification.md](verification.md) - what was read, what was not run, and environment limitations

## Grounding

Design docs used: `README.md`, `lat.md/land-water.md#Farm utilities`, `lat.md/enterprise-economics.md` (energy enterprises and final energy settlement guards), `lat.md/catalog-domains.md`, `lat.md/machinery-labor.md` (export metering), and the tool catalog sections for markets. Source roots: `src/farmbench/engine/power-system.ts`, `src/farmbench/engine/diversified-enterprises.ts`, `src/farmbench/tools/registry/{operations,diversification,water,inputs,infrastructure}.ts`, `src/farmbench/engine/observe*.ts`.
