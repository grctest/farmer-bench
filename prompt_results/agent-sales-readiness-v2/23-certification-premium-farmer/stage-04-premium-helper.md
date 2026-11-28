# Stage — Premium helper

Audit lens: Active certification multiplies sale price while a failed audit must remove it.

## What this stage checks

Does `certificationPremiumPct` multiply a settled price?

## Sources consulted (re-run)

`src/farmbench/engine/certifications.ts#certificationPremiumPct:223`; sale handlers at `registry-livestock-sales.ts:977`, `markets-specialty.ts:1727`

Design intent: `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`, `lat.md/community-welfare.md`.

## Verified result

WORKS — the pct is multiplied into payable cents on five live sale paths.

## Findings

No open finding at this stage.

## Fix pointer

No change.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
