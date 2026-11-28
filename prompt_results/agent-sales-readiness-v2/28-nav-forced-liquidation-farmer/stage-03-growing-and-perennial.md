# Stage — Growing and perennial value

Audit lens: Book value buckets and bankruptcy haircuts must agree with what sales actually realize.

## What this stage checks

Are growing/perennial values realized on sale?

## Sources consulted (re-run)

`src/farmbench/engine/crop-valuation.ts#growingCropValueCents`, `#perennialStandValueCents`

Design intent: `lat.md/scoring.md`, `lat.md/enterprise-economics.md`, `lat.md/marketing-channels.md`.

## Verified result

PARTIAL — the helpers are live and feed NAV, but no fresh seeded scenario with priced stands was observed; the prior run reported zero such buckets.

## Findings

Linked findings: [F-04](findings-and-fixes.md#f-04)

## Fix pointer

Add a mid-season scenario carrying priced stands and a verified sale.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
