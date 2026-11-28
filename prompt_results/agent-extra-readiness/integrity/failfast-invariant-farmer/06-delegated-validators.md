# Stage 6 — Delegated validators

## Contract

Domain validators must be invoked on every tick, tool commit and persisted read.

## Implementation and live-caller chain

`assertStateInvariants:106-189` delegates ~70 checks including `assertUniqueIds:111`, `assertNonNegative:113`, `assertLedger:149`, field/soil/livestock/commerce families. The tool-commit path now shares this hub (`dispatcher.ts:1513`).

## Evidence

- **source-verified:** hub body and dispatcher call.
- **runtime-probed:** a cash mismatch was caught by the hub via the tool path.

## Verdict

**Works.** Delegated validators are live on all three boundaries. No finding.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
