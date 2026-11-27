# Stage 7 — Dispatcher probe

**Status: attempted, blocked; no tool-level run result claimed.**

A fixed-seed dispatcher probe was attempted (seed `'1'`, `createRun`/`createSession`/`invokeTool`, Node ESM loader with a `bun:sqlite` shim). It never reached dispatch because of repeated `EIO` errors on `node_modules` ESM files and a full `/tmp` tmpfs; Bun 1.3.14 is not installed. No live model provider was invoked, and no tool result is inferred from the attempt.

Source-verified expectations (not observed):

- `roll_forward_contract` (`advanced-systems.ts:1000`): with an open priced contract and cash, returns `OK`, a positive/negative `feeCents` ledger effect, and a re-priced contract at `:1104-1109`.
- `cancel_forward_contract` (`:1147`): returns `OK` with `buybackCents`, `feeCents`, `netCents` and a cash post at `:1199-1240`.
- `claim_force_majeure` (`:1292`): without `state.forceMajeure.filed` or an inspector notice, returns `CLAIM_DENIED`/`EVIDENCE_MISSING` (`:1333-1344`); with recorded evidence, returns `OK` with `status:'ACT_OF_GOD'` and defers cash to Night (`marketing-contracts.ts:945-1004`).

**Finding (medium, source-verified):** no committed seed-1 reference case exercises all three tools. Fix: add a `contract_relief_actions` mechanic scenario that signs a forward, calls the three tools with and without evidence, and asserts fee cash deltas, contract statuses and the Night reconciliation line.

Live-caller chain: tools (`advanced-systems.ts:997,1144,1289`) → helpers (`marketing-contracts.ts:1397,1463,1530`) → ledger (`:1069,1201`; Night `:956`). Source-verified, not runtime-probed.
