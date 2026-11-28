# Stage 4 — Record-completion guard

## Contract

The completion marker must block a second payment whichever path arrives second.

## Implementation and live-caller chain

All three paths test `(record.note ?? '') === 'credits settled'` before posting and set it after (`advanced-systems.ts:1613/1651`, `ecosystem-markets.ts:495/529`, `financial-lifecycle.ts:249/292`).

## Evidence

- **runtime-probed:** second `expireEcosystemRecordsForState` sweep produced 0 postings and 0 cash delta.
- **source-verified:** marker-before-early-return ordering.

## Verdict

**Works.** No finding.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
