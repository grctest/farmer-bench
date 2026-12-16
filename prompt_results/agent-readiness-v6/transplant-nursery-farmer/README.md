# Plug-and-transplant nursery farmer - readiness audit

**Overall verdict: Partially functional**

- **Technical support:** the nursery batch lifecycle is live - bounded batches with unique ids, health advanced at Night from nursery disease pressure, a consumed batch turned into a real planting work order (no direct-seed substitution), readiness/expiry alerts and one-time consumption with cancellation restore. Two guards are weak: a zero-health batch is not rejected at hand-off, and the weather factor can only discount (0.9-1.0), never kill.
- **Economic result:** **not established**. No fixed-seed plug-nursery margin; plug cost, labour and lost-batch risk versus the established crop's sale are unmeasured.

Context: `realism_v1`, opening `standard`, 365 days. No dispatcher probe authorized - **not re-probed**.

## Stages

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Batch identity | [stage-1-batch-identity.md](stage-1-batch-identity.md) | Fully functional |
| 2 | Planting hand-off | [stage-2-planting-hand-off.md](stage-2-planting-hand-off.md) | Fully functional |
| 3 | Weather survival | [stage-3-weather-survival.md](stage-3-weather-survival.md) | Partially functional |
| 4 | Alerts and windows | [stage-4-alerts-windows.md](stage-4-alerts-windows.md) | Fully functional |
| 5 | Economics | [stage-5-economics.md](stage-5-economics.md) | Not verifiable |

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
