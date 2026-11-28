# Stage — Settlement and evidence

Audit lens: Book value buckets and bankruptcy haircuts must agree with what sales actually realize.

## What this stage checks

Does a fixed-seed year show value landing in cash/receivables/NAV?

## Sources consulted (re-run)

`docs/reference/scripted-year-baseline.json` (seed-1 profit −20,105,289; three unprofitable seeds); lens 28 seed 3 deltaCents 349952; `lifecycle-drivers-environmental.ts:1214-1220`

Design intent: `lat.md/scoring.md`, `lat.md/enterprise-economics.md`, `lat.md/marketing-channels.md`.

## Verified result

PARTIAL — the committed year reproduces the prior probe figures (corroborated artifact), but the persona lens is `machineLens(SOUND, WORN)`, a machine-resale proxy, not a holding-vs-liquidation comparison.

## Findings

Linked findings: [F-01](findings-and-fixes.md#f-01), [F-02](findings-and-fixes.md#f-02)

## Fix pointer

Add a real liquidation scenario and derive quotes from the haircut table.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
