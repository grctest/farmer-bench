# lime — stage gate index

Evidence class: source-verified (no runtime probe). Gates: **E**xposed, **R**eachable,
e**X**ecuted, **E**ffective (F), **O**bservable/recoverable, **S**ettled/durable,
**P**repeatable/economical. Full traces and evidence matrices live in the per-stage
documents linked from [README.md](README.md).

| # | Stage | E | R | X | F | O | S | P | Result |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Identity and catalog | pass | pass | pass | pass | pass | pass | n/a | fully functional |
| 2 | Purchase and inventory | pass | pass | pass | pass | pass | pass | pass | fully functional |
| 3 | Application mechanics | pass | pass | pass | partial | pass | pass | pass | partially functional (L-1) |
| 4 | Best and worst use | pass | pass | pass | partial | pass | pass | pass | partially functional (L-9, L-11) |
| 5 | Enterprise interaction | pass | pass | pass | pass | pass | pass | pass | fully functional |
| 6 | Observation and alerts | pass | pass | pass | pass | pass | pass | pass | fully functional |
| 7 | Failure modes and recovery | pass | pass | pass | pass | pass | pass | pass | fully functional (L-8 resolved) |
| 8 | Profit, invariants and repeatability | pass | pass | pass | pass | pass | pass | not probed | not verifiable |

`n/a` means the gate is not applicable to that stage (catalog identity has no
repeatability loop of its own). `not probed` means the source supports the path but
no fixed-seed run was executed, so runtime success is not claimed.

Documents:
[01](stage-01-identity-and-catalog.md) · [02](stage-02-purchase-and-inventory.md) ·
[03](stage-03-application-mechanics.md) · [04](stage-04-best-and-worst-use.md) ·
[05](stage-05-enterprise-interaction.md) · [06](stage-06-observation-and-alerts.md) ·
[07](stage-07-failure-modes-and-recovery.md) ·
[08](stage-08-profit-invariants-repeatability.md)
