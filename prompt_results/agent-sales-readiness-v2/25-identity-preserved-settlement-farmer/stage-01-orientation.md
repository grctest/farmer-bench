# Stage — Orientation

Audit lens: Conforming IP lots earn a capped premium, failed lots a discount, and identity gates must fail closed.

## What this stage checks

Does `buildObservation` show specialty contract terms, gates and sample status?

## Sources consulted (re-run)

`src/farmbench/engine/observe.ts:1552-1557`

Design intent: `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`, `lat.md/catalog-domains.md`.

## Verified result

PARTIAL — `identityPreserved` exposes `lotId`, `programmeId`, `premiumCentsPerBu`, `enablingTool`; no gate vector or sample status.

## Findings

Linked findings: [F-03](findings-and-fixes.md#f-03)

## Fix pointer

Add a per-gate pass/fail vector with a remediation enabling tool.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
