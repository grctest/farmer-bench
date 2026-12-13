# 47 - The deadstock-versus-cull farmer

Narrow sales lens: **deadstock has only disposal deadlines; saleable culls are the only real sale path**. This audit traces whether a death creates a real disposal obligation (cost, fine, standing, outbreak) while a live cull still settles cash through the public sale tool, and whether the two paths are kept distinct.

## Verdict

**PASS WITH FINDINGS** - deadstock is a genuine cost/compliance path and cull sale is a genuine cash path; no Critical or High defect found. Three Low issues around argument handling and deadline consistency remain.

- Technical result: deadstock blocks sale through a shared gate (`DEADSTOCK_NOT_SALEABLE`), disposal is a paid task with late fines and a compounding Night charge, and the live cull sale posts cash, book-value removal and buyer standing.
- Economic result: **not established** - no dispatcher probe or fixed-seed year was authorized. Runtime not re-probed.

## Documents

| Stage | Document |
|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Deadstock clock | [stage-2-deadstock-clock.md](stage-2-deadstock-clock.md) |
| 3 Compliance gate | [stage-3-compliance-gate.md](stage-3-compliance-gate.md) |
| 4 Disposal path | [stage-4-disposal-path.md](stage-4-disposal-path.md) |
| 5 Cull path | [stage-5-cull-path.md](stage-5-cull-path.md) |
| 6 Sale call | [stage-6-sale-call.md](stage-6-sale-call.md) |
| 7 Negative test | [stage-7-negative-test.md](stage-7-negative-test.md) |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |
| Verification | [verification.md](verification.md) |

## Finding counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 3 |

## Design docs used

`lat.md/environmental-systems.md#Waste handling`, `lat.md/livestock.md`, `lat.md/compliance-trade.md`, `README.md`.
