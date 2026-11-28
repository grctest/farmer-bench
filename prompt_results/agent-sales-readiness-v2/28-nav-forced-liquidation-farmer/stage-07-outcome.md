# Stage — Outcome

Audit lens: Book value buckets and bankruptcy haircuts must agree with what sales actually realize.

## What this stage checks

Is the season ranked on realized value?

## Sources consulted (re-run)

`scoring.ts#scoreFarmRun`; `runner/rankability.ts#RANKABLE_OUTCOMES`

Design intent: `lat.md/scoring.md`, `lat.md/enterprise-economics.md`, `lat.md/marketing-channels.md`.

## Verified result

WORKS — `scoreFarmRun` forces the bankruptcy basis and rankable outcomes are registered.

## Findings

No open finding at this stage.

## Fix pointer

No change.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
