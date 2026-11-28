# Stage — Audit report

Audit lens: Lot lineage and custody records should reduce sale risk and rejection.

## What this stage checks

Is `chainAuditReport` more than a notice and does a sale tool read it?

## Sources consulted (re-run)

`src/farmbench/engine/chain-audit.ts#chainAuditReport:37`; `observe-views.ts:960`

Design intent: `lat.md/compliance-trade.md`, `lat.md/crops.md`, `lat.md/enterprise-economics.md`.

## Verified result

WORKS — the report is read into observation and drives remediation notices.

## Findings

No open finding at this stage.

## Fix pointer

No change.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
