# Stage 5 — Enabling tool

Question: does each alert name a callable tool that refreshes or replaces the stale item under `--seed 1`?

## What works

- Imagery alerts name `order_imagery`, registered by `src/farmbench/tools/registry/imagery.ts#imageryToolEntries`; the handler charges cash and owner hours and persists a new dated order (`orderImagery`).
- Advice alerts name `get_advice`, registered by `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`; a fresh read for the same source/topic is possible after the dedupe day rolls.
- Enabling-tool integrity is validated at the registry boundary (`src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference`) and the observation normalises aliases (`observe-alerts.ts#noticeEnablingTool`).

## What is broken or missing

- Both alerts point at paid tools but state no cost; the agent must make a separate read to learn the fee (minor).
- `order_imagery` replaces the reading with a new order id rather than refreshing the existing one, so the old order keeps alerting until the 12-order cap evicts it.

## Evidence

- Source-verified: `registry/imagery.ts`; `info-advice.ts`; `enabling-tool-integrity.ts`.
