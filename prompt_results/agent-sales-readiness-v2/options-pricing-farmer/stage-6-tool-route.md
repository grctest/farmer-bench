# Stage 6 - Tool route

Do `open_option` and `settle_option` dispatcher actions mutate real state and
post cash?

**Verdict: Functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| `open_option` | posts premium and short margin, charges the exchange fee, appends the position | `src/farmbench/tools/registry/advanced-systems.ts:1018-1125` |
| `settle_option` | posts settlement cash, releases margin, charges the fee, updates status | `src/farmbench/tools/registry/advanced-systems.ts:1191-1305` |
| Exchange fee | once-keyed per side | `src/farmbench/engine/markets.ts:184-206`, `src/farmbench/tools/registry/advanced-systems.ts:1107-1113`, `:1266-1272` |
| Id minting | sequence scanned from taken ids, collision-checked | `src/farmbench/tools/registry/advanced-systems.ts:830-843`, `:900-925` |
| Phase | both `*` | `src/farmbench/tools/registry/advanced-systems.ts:848`, `:1145` |

## Trace

Both routes mutate state: `open_option` writes `state.options.positions` and the ledger/cash; `settle_option` replaces the position with its settled form and posts cash. Ids are minted by scanning existing positions (unlike the futures path, this is collision-safe). The exchange fee is idempotent by `onceKey`.

## What works

- Exposed, reachable and state-mutating on both sides.
- Short margin released only at settlement.

## What is missing

- Nothing for this stage.

## Fix

None.

## Evidence class

source-verified.
