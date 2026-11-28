# Stage — Orientation

Audit lens: Active certification multiplies sale price while a failed audit must remove it.

## What this stage checks

Does `buildObservation` show certification status, transition stage and premium channels?

## Sources consulted (re-run)

`src/farmbench/engine/observe.ts#credentials.certifications`; `tools/registry/certification.ts:340,411-413`

Design intent: `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`, `lat.md/community-welfare.md`.

## Verified result

WORKS / PARTIAL — status, record counts, premiumPct and enabling tool are exposed, and audit outcome (`lastAuditPassed`, `lastAuditSkipped`, `lastAuditYearIndex`) is now surfaced; the seeded draw itself is not requestable.

## Findings

Linked findings: [F-02](findings-and-fixes.md#f-02)

## Fix pointer

Publish the deterministic audit trigger alongside the outcome fields.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
