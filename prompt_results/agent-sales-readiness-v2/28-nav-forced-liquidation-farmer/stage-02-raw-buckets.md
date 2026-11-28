# Stage — Raw buckets

Audit lens: Book value buckets and bankruptcy haircuts must agree with what sales actually realize.

## What this stage checks

Do the summed buckets correspond to assets the agent can own?

## Sources consulted (re-run)

`src/farmbench/engine/scoring.ts#collectRawSums:535`, `#navCore`

Design intent: `lat.md/scoring.md`, `lat.md/enterprise-economics.md`, `lat.md/marketing-channels.md`.

## Verified result

WORKS / CAVEAT — one shared fold feeds both bases; the helper is module-private, so agents cannot query raw sums directly.

## Findings

Linked findings: [F-03](findings-and-fixes.md#f-03)

## Fix pointer

Export as a read API or mark it internal in `lat.md/scoring.md`.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
