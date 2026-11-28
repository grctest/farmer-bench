# Stage 3 — Sell pivot

## Contract

Selling livestock/machines must free ids without recycling them.

## Implementation and live-caller chain

Machine id minting uses `machineIdFromSequence` → `nextSequenceNumber('machinery', machines)` (`tools/registry/machinery.ts:294`); herd re-buy uses `createId('herd', nextSequenceNumber('herd', state.livestock))` (`registry-livestock-sales.ts:1670`).

## Evidence

- **source-verified + runtime-probed (prior season probe):** seed-1 machine sell/re-buy minted `M-1` without reuse.

## Verdict

**Works for machines/herds.** No finding.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
