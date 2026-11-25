# Stage 7 — Probe

The agent wants to compare a default run with and without a successful appeal and see cash or reputation restored. **Unavailable:** no runtime transcript was obtainable; three fixed-seed attempts failed with injected I/O errors on the shared mount.

## What works

- Source-verified contrast machinery exists: default posts a haircut and reputation hit (`src/farmbench/engine/marketing-contracts.ts:740-771,900`), appeal restores standing, reputation and clears markers (`src/farmbench/tools/registry/market-channels.ts:141-161,200-202`), so a before/after probe would be meaningful.
- `get_market_standing` (`market-channels.ts:222-242`) and `get_reputation` expose the two stores a probe would compare.

## What is broken or missing for an AI agent

- No committed default-vs-appeal transcript exists, and the CLI probe failed three times (`EIO reading .../cli/commands/smoke.ts`, `Cannot find module './cli/commands/archive-run.ts'`, `EIO reading .../cli/commands/report.ts`, `EIO reading .../version.ts`). No result is fabricated.
- Even with a working probe, the schema gap (F-01) means a schema-driven agent may be unable to supply the evidence needed for the granted arm.

## How to fix

1. Fix F-01, then re-run `--seed 1` through `createRun → createSession → invokeTool` with a signed `deferred_pay` contract, a forced default, a denied appeal and a granted appeal, committing cash, receivable, `defaults`, `blacklistedBuyers` and buyer score. [[lat.md/validity-evidence#Baselines]]

## Evidence

Probe attempts and exact errors recorded in [findings-and-fixes.md](findings-and-fixes.md#F-06). Source chains: `marketing-contracts.ts:740-771,900`; `market-channels.ts:141-161,200-202,222-242`. [[lat.md/agent-readiness#Sales and valuation prompts]]
