# Stage 5 — Notice path

## Contract

Each notice must mint a fresh id after a pivot.

## Implementation and live-caller chain

`uniqueNoticeId` (`core/ids.ts:182-187`) suffixes repeated bases against the current notices list and is live in workforce, water-rights, ecosystem-markets, finance, certification and many other callers.

## Evidence

- **source-verified:** many live callers; runtime-probed notice ids stable in seed-1 runs.

## Verdict

**Works.** No finding.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
