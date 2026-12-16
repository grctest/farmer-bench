# Feedlot finishing farmer (bought-in feeders only) - readiness audit

**Overall verdict: Partially functional**

- **Technical support:** buying, feeding, growing and selling feeder cattle are wired - purchase age and weight defaults, ration evaluation, gain from quality-adjusted reserves, sale gates and head/value conservation. The finishing enterprise is nonetheless scored on the shared cow-calf age curve, and a caller can suppress the ration-switch penalty.
- **Economic result:** **not established**. No fixed-seed finishing margin; bought-in feeders plus feed cost versus sale weight is unmeasured.

Context: `realism_v1`, opening `standard`, 365 days. No dispatcher probe authorized - **not re-probed**.

## Stages

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Feeder identity | [stage-1-feeder-identity.md](stage-1-feeder-identity.md) | Fully functional |
| 2 | Gain math | [stage-2-gain-math.md](stage-2-gain-math.md) | Fully functional |
| 3 | Ration discipline | [stage-3-ration-discipline.md](stage-3-ration-discipline.md) | Partially functional |
| 4 | Sale gates | [stage-4-sale-gates.md](stage-4-sale-gates.md) | Fully functional |
| 5 | No calving branch | [stage-5-no-calving-branch.md](stage-5-no-calving-branch.md) | Fully functional |

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
