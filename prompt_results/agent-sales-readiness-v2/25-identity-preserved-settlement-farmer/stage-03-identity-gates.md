# Stage — Identity gates

Audit lens: Conforming IP lots earn a capped premium, failed lots a discount, and identity gates must fail closed.

## What this stage checks

Do all four gate helpers fail closed?

## Sources consulted (re-run)

`src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates:~1128`

Design intent: `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`, `lat.md/catalog-domains.md`.

## Verified result

WORKS — `cleanoutComplete`, `isolationDistanceMet`, `offTypeToleranceMet`, `refugeComplianceMet` are all consumed.

## Findings

No open finding at this stage.

## Fix pointer

No change.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
