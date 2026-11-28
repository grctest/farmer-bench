# Stage 2 — Baseline snapshot

## Contract

A seed-1 season must permit snapshotting every id set at each validated tick.

## Implementation and live-caller chain

`assertStateInvariants` is now invoked at tool commit (`dispatcher.ts:1513`), tick (`tick.ts:103`), phase (`facade.ts:307`), persisted read (`snapshot-storage.ts:344`) and scheduler (`scheduler/index.ts:1268`), providing tick-visible validation points for a harness.

## Evidence

- **source-verified:** five hub call sites.

## Verdict

**Works.** No finding.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
