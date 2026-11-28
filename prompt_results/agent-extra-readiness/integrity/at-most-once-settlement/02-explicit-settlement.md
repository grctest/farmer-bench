# Stage 2 — Explicit settlement

## Contract

The explicit tool must pay once and write `note: 'credits settled'` before any early return.

## Implementation and live-caller chain

`tools/registry/advanced-systems.ts#settleEcosystemTool:1593-1674` checks the marker at `:1613-1615` (`ALREADY_SETTLED`), prices with `ecosystemCreditPaymentCents` (`:1627`), posts, then writes the marker at `:1651`.

## Evidence

- **source-verified:** guard before payment and marker write.

## Verdict

**Works.** No finding.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
