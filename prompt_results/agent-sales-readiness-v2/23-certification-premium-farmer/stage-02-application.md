# Stage — Application

Audit lens: Active certification multiplies sale price while a failed audit must remove it.

## What this stage checks

Is `createCertificationApplication` exposed and does it mutate state?

## Sources consulted (re-run)

`src/farmbench/engine/certifications.ts#createCertificationApplication`; `tools/registry/certification.ts#apply_certification:116`

Design intent: `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`, `lat.md/community-welfare.md`.

## Verified result

WORKS — the tool calls the engine function and persists a real application.

## Findings

No open finding at this stage.

## Fix pointer

No change.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
