# 54 - The net-metering farmer

Audit of the narrow sales lens: **electricity as a catalogued input, and grid export settling only metered surplus** - does a power-aware AI agent get a reachable, observable, real net-metering value flow across a full 365-day season?

Evidence labels: **source-verified** (file/symbol plus caller chain), **committed-artifact** (checked-in JSON), **runtime-probed** (dispatcher probe), **historical** (prior artifacts).

No dispatcher probe was executed on this run: the operator forbids test/compute-heavy execution for this audit. Every finding is source-verified with `--seed 1` recorded as the probe convention, plus committed-artifact evidence where an artifact exists.

## Verdict

**Partial - not season-ready for net metering.**

The power seam is real: `powerAvailable` gates live automation, security, herd-work and digester paths; `reportGridOutage`/`advancePowerNight` mutate state and post priced generator fuel; and a genuine metered-export settlement (`sell_power_export` / `settle_power_export`) exists with an engine-derived tariff and an idempotent ledger key.

But the net-metering loop an agent would actually play is not closed:

- The electricity catalog row is **quoted but unbuyable** - no supplier policy covers `utility`, so `order_input` refuses it while `get_input_market` still lists it.
- **Standalone generator surplus has no settlement path** - `creditStandalonePowerSurplus` has no caller, yet the status tools advertise `settle_power_export` as the credit tool.
- The export meter is credited **only** by converted energy sites, **only** at the day-365 annual settlement, and the sale is a manual `M/A/E` tool. There is no automatic settlement and the meter is **not in NAV**, so a missed final-day sale forfeits the whole net-metering credit.
- A grid outage does **not** gate irrigation pumping - the only live electricity-cost path - so the power seam and the energy-cost seam are disconnected.
- The committed evidence for this persona is a **proxy near-duplicate lens** (53 and 54 differ only by a control availability number) that prices the opt-in power-availability NAV bucket and a synthetic electricity lot, never an export meter or settlement.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | partial - power yes, export term only after the meter is credited |
| 2 Power availability | [stage-2-power-availability.md](stage-2-power-availability.md) | works for automation/security/fridge/digester; gap: irrigation |
| 3 Outage handling | [stage-3-outage-handling.md](stage-3-outage-handling.md) | works - state mutation and priced fuel; NAV-neutral by default |
| 4 Purchased input | [stage-4-purchased-input.md](stage-4-purchased-input.md) | dead - catalogued but unbuyable and unconsumed |
| 5 Energy cost | [stage-5-energy-cost.md](stage-5-energy-cost.md) | works - real `utilities`/cash debit; cost-only |
| 6 Export path | [stage-6-export-path.md](stage-6-export-path.md) | partial - metered export real; standalone surplus and season timing not |
| 7 Caller price | [stage-7-caller-price.md](stage-7-caller-price.md) | works - caller price discarded and echoed |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | partial - real postings, no committed 365-day exercise |

## Top findings

1. **F54-H1** - Export credit has a one-day, manual settlement window and is invisible to NAV; a missed day-365 sale loses it entirely.
2. **F54-H2** - The persona's committed counterfactual never touches net metering; lens 54 is a near-duplicate of lens 53 over the opt-in power bucket plus a synthetic electricity lot.
3. **F54-H3** - Electricity is a phantom catalog input: quoted at 12 c/kWh, unbuyable (no `utility` supplier), and not the price the power seam uses (8 c/kWh).

Full ranked list: [findings-and-fixes.md](findings-and-fixes.md).
