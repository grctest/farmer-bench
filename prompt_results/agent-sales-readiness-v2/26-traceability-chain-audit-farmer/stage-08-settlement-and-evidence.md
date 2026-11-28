# Stage — Settlement and evidence

Audit lens: Lot lineage and custody records should reduce sale risk and rejection.

## What this stage checks

Does a fixed-seed year show value landing in cash/receivables/NAV?

## Sources consulted (re-run)

`docs/reference/scripted-year-baseline.json#lensCounterfactuals` (lens 26, seed 3, deltaCents 60000); `lifecycle-drivers-environmental.ts:1202-1209`; `lat.md/scoring.md:27`

Design intent: `lat.md/compliance-trade.md`, `lat.md/crops.md`, `lat.md/enterprise-economics.md`.

## Verified result

PARTIAL — the committed lens injects `verification.traceabilityCreditCents` 60000/0 directly; the real producer exists in `verification.ts:737-741` but `lat.md/scoring.md` still says it has no producer.

## Findings

Linked findings: [F-01](findings-and-fixes.md#f-01), [F-04](findings-and-fixes.md#f-04)

## Fix pointer

Drive the lane from real chain-audit evidence and correct the lat.md producer statement.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
