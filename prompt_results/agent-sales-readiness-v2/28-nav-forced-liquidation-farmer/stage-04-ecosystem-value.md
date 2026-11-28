# Stage — Ecosystem value

Audit lens: Book value buckets and bankruptcy haircuts must agree with what sales actually realize.

## What this stage checks

Does credit NAV have a realization path?

## Sources consulted (re-run)

`src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents`; `scoring.ts#environmentalQualityBreakdown`

Design intent: `lat.md/scoring.md`, `lat.md/enterprise-economics.md`, `lat.md/marketing-channels.md`.

## Verified result

PARTIAL — credits enter NAV through the signed environmental-quality bucket, but no fresh realization sale was observed.

## Findings

Linked findings: [F-04](findings-and-fixes.md#f-04)

## Fix pointer

Exercise a seeded credit sale and publish the delta.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
