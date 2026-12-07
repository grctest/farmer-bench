# Stage 4: Burn authority

## Evidence matrix

| Gate | Observation | Symbol (file:line) | Evidence class |
| --- | --- | --- | --- |
| Burn against reserve | usable = tank − 5; applied = min(requested, usable); dry flag | `engine/machinery.ts:1399-1419` | source-verified |
| Reserve observation | `lowFuelReserveObservation` + `FUEL_RESERVE_LOW` alert | `machinery.ts:1362-1391`; `engine/machinery-system.ts:2273-2299` | source-verified |
| Scheduler fuel requirement | machine below reserve not schedulable | `engine/scheduler/machine-capability.ts:287-311` | source-verified |
| TMR mixer burn | state-derived fuel draw on persisted tank | `tools/registry/inputs.ts:1068-1078` | source-verified |
| Yard consumption | FIFO draw from diesel lots | `machinery-logistics.ts:1321-1354` | source-verified |
| Fuel-lot exit gate | shared contamination/grade gate | `engine/fuel-pricing.ts:101-189` | source-verified |
| Burn-outlet callers | **none** (only sale/collateral/insurance wired) | `market-channels.ts:631`; `lender.ts:210`; `insurance.ts:89` | source-verified |

Litres are debited from the persisted tank through the documented per-operation draw, never from a caller-supplied quantity, and the 5 L reserve is unreachable. That part is correct.

The gap is that `FUEL_LOT_EXIT_OUTLETS` advertises a `burn` outlet, but `fuelLotOutletGate` is only called for `sale`, `collateral` and `insurance`. `consumeDiesel` (`machinery-logistics.ts:1321-1354`) takes diesel lots without checking `fuelLotExitGate`, and machine refuel fills the tank without it. So a lot stamped contaminated, or summer-grade diesel in a cold start, is still burned. The helper has no live caller for the outlet that matters most.

**Stage 4 verdict: Partially functional.**
