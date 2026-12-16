# Three-enterprise shared-capacity farmer - readiness audit

**Overall verdict: Partially functional**

- **Technical support:** one capacity pool is real. `capacityResourcesForState` derives crew from employed hands (plus an onboarding-weighted share), machines and trucks from one serviceable fleet, and `phaseCapacity` multiplies window hours by those counts; the scheduler ranks orders deterministically and applies one `machineCapabilityVerdict`. Shared ancillary caps, work windows, power and cooler gates are all state-derived. The remaining gap is accounting: shared-asset costs settle at farm level with no per-enterprise allocation.
- **Economic result:** **not established**. No fixed-seed three-enterprise margin; whether the three enterprises together beat their shared costs is unmeasured.

Chosen persona: dairy + greenhouse + apiary contending over one crew pool, one excavator of power, and the shared cooler/power budget.

Context: `realism_v1`, opening `standard`, 365 days. No dispatcher probe authorized - **not re-probed**.

## Stages

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Activation | [stage-1-activation.md](stage-1-activation.md) | Fully functional |
| 2 | Shared capacity | [stage-2-shared-capacity.md](stage-2-shared-capacity.md) | Fully functional |
| 3 | Arbitration | [stage-3-arbitration.md](stage-3-arbitration.md) | Fully functional |
| 4 | Shared asset | [stage-4-shared-asset.md](stage-4-shared-asset.md) | Partially functional |
| 5 | Settlement | [stage-5-settlement.md](stage-5-settlement.md) | Partially functional |

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
