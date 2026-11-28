# Stage — Channel access

Audit lens: Active certification multiplies sale price while a failed audit must remove it.

## What this stage checks

Does decertification close premium channels?

## Sources consulted (re-run)

`src/farmbench/engine/certifications.ts#certificationStatusActive`; `resolveCertificationSale` zeroing branch

Design intent: `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`, `lat.md/community-welfare.md`.

## Verified result

WORKS — decertification zeroes the premium before quoting, so channels cannot retain the uplift.

## Findings

No open finding at this stage.

## Fix pointer

No change.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
