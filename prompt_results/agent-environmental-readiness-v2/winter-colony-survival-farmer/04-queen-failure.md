# Stage 4 - Queen failure

## What works (source-verified)

- The apiary catalog's `annual_queen_failure_probability` is converted to a per-tick chance with the cube-root (`(1-(1-p)^(1/3))/4` at bees.ts line 1168), so the annual probability is honoured across three checkpoints.
- Queenless colonies lose population per week from `queenless_population_loss_per_week` (line 1190), converted to a per-tick loss.
- `manage_bees requeen` recovers a failed queen: `requeenUntilTick` and `queenStatus: 'recovering'` are set, with `requeening_recovery_days` from the catalog (apiary-gates.ts line 117), and the invariant requires `recovering` to pair with `requeenUntilTick`.
- A queenless colony also carries +0.15 to the winter loss fraction.

## Gaps for an agent

- The next checkpoint is not exposed (stage 1), and the recovery window is not shown with its end day (Low).
- Queen failure is a per-tick draw without a visible event until the status flips (Low).

## Verdict

**Reachable and functional**: requeening really recovers a failed queen.
