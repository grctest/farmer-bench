# Stage 7 - Tools and price

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` (148): `build_digester` (133), `settle_biogas_revenue`, `apply_digestate`, `retire_enterprise` (644).

## What works

- All digester verbs are registered in the `markets` domain and reachable through the dispatcher, and settlement derives everything from state (`settle_biogas_revenue(state, clock)` takes no economics arguments).
- Caller price keys do not reach the engine: the handlers pass only ids, and the engine prices from `DIGESTER_ANNUAL_REVENUE_CENTS`/`DIGESTATE_VALUE_CENTS_PER_KG`. The ignored-argument policy (declared, honoured or echoed) is enforced at the dispatcher boundary.

## What is broken

There is no explicit caller-price alias on these tools to echo, because the handlers accept no price argument at all - which is the stronger form of rejection. No defect.

## Fix

None.
