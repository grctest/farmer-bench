# Heavy-rain crusting farmer — audit index (renewed 2026-11-30)

This folder audits only the rain-crusting → replant tech tree through the public tool surface over a 365-day season against **current** `src/` and `lat.md` (non-test docs plus root `README.md`). All findings were re-verified against current source; items that no longer reproduce are listed as resolved in `findings-and-fixes.md`.

| Document | Loop stage | Verdict |
|---|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation: rain, soil temperature, trafficability | Works |
| [stage-2-planting-into-a-rain-prone-window.md](stage-2-planting-into-a-rain-prone-window.md) | Planting into a rain-prone window | Works |
| [stage-3-heavy-rain-crusting.md](stage-3-heavy-rain-crusting.md) | Heavy-rain crusting | Works |
| [stage-4-population-assessment.md](stage-4-population-assessment.md) | Population versus replant trigger | Works; shared derivation now used |
| [stage-5-replant-execution.md](stage-5-replant-execution.md) | Replant work orders and second cost | Works |
| [stage-6-stand-recovery-and-yield-effect.md](stage-6-stand-recovery-and-yield-effect.md) | Stand recovery and yield | Works; clamp edge case |
| [stage-7-profit.md](stage-7-profit.md) | Profit over a fixed-seed year | Partial proof |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and exact fixes | 2 current findings |

**Overall verdict:** PARTIAL — the crust curve, stand loss, replant gate, population read and yield channel are live and wired. The former morning-read lag is resolved (`get_replant_advice` reads `stand.crustRain48hMm`); the remaining gaps are a soil/compaction profit proxy and an unclamped rolling-recovery edge case. Four former findings are fixed. Evidence labels are defined in `findings-and-fixes.md`: [S] source-verified, [A] committed-artifact. No provider or test suite was run and nothing outside this folder was written.
