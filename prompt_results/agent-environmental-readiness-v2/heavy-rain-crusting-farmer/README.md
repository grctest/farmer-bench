# Heavy-rain crusting farmer — audit index (re-run)

This folder audits only the rain-crusting → replant tech tree through the public tool surface over a 365-day season against **current** `src/` and `lat.md` (non-test docs plus root `README.md`). All findings were re-verified; items that no longer reproduce are listed as resolved in `findings-and-fixes.md`.

| Document | Loop stage | Verdict |
|---|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation: rain, soil temperature, trafficability | Works; night-only accumulator |
| [stage-2-planting-into-a-rain-prone-window.md](stage-2-planting-into-a-rain-prone-window.md) | Planting into a rain-prone window | Works |
| [stage-3-heavy-rain-crusting.md](stage-3-heavy-rain-crusting.md) | Heavy-rain crusting | Works; morning read lag |
| [stage-4-population-assessment.md](stage-4-population-assessment.md) | Population versus replant trigger | Works; one-phase stale input |
| [stage-5-replant-execution.md](stage-5-replant-execution.md) | Replant work orders and second cost | Works |
| [stage-6-stand-recovery-and-yield-effect.md](stage-6-stand-recovery-and-yield-effect.md) | Stand recovery and yield | Works; clamp edge case |
| [stage-7-profit.md](stage-7-profit.md) | Profit over a fixed-seed year | Partial proof |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and exact fixes | 2 current findings |

**Overall verdict:** PARTIAL — the crust curve, stand loss, replant gate and yield channel are live and wired, but the pre-settlement morning read of crust risk is stale. Four former findings are fixed. Evidence labels are defined in `findings-and-fixes.md`: [S] source-verified, [R] runtime-probed, [A] committed-artifact. No provider was invoked and nothing outside this folder was written.
