# Stage 6 — Cross-collection check

## Contract

All twelve collections plus machine/operator ids must be collision-free after re-buy.

## Implementation and live-caller chain

`assertUniqueIds:1093-1173` performs per-collection sweeps and work-order binding sweeps; prefixes keep namespaces distinct. No global cross-prefix sweep exists, but prefixed ids cannot collide across collections.

## Evidence

- **source-verified:** full list of `assertUnique` calls.

## Verdict

**Works within the documented scheme.** No finding.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
