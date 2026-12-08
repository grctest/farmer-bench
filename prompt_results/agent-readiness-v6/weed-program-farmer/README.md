# Weed-program farmer - agentic readiness audit

Overall verdict: **Partially functional -> Partially functional (unchanged)**.

- Technical result: seedbank/carryover Night dynamics, herbicide and mechanical
  weed orders, tillage policy, rotation quality and settlement are registered
  and wired. Two material gaps: the shared resistance gate is mode-blind, and
  the Night seedbank update never credits completed control.
- Economic result: not established. No fixed-seed 365-day run was executed
  (runtime not re-probed).

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard
diversified farm", horizon 365 days. Runtime: **not re-probed** (no dispatcher
probe; `bun test`, check chain, model provider and lat CLI not run).

Evidence labels: **source-verified** (file:line), **committed-artifact**,
**runtime-probed**, **historical**. Nothing here is runtime-probed.

## Stage index

| Stage | Document | Gate summary |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | functional (read-only) |
| 2 Seedbank and carryover | [stage-2-seedbank-carryover.md](stage-2-seedbank-carryover.md) | partially functional |
| 3 Mode rotation | [stage-3-mode-rotation.md](stage-3-mode-rotation.md) | partially functional (mode-blind gate) |
| 4 Mechanical control | [stage-4-mechanical-control.md](stage-4-mechanical-control.md) | partially functional |
| 5 Tillage and rotation | [stage-5-tillage-rotation.md](stage-5-tillage-rotation.md) | functional |
| 6 Label gates | [stage-6-label-gates.md](stage-6-label-gates.md) | functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | not verifiable (source-only) |

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Enhancement pass

All four original findings re-verified against current source: 3 confirmed, 1 corrected (F-41-2: scope expanded - herbicide passes have no seedbank effect either), 0 invalidated, 0 new. Verdict unchanged; runtime not re-probed.
