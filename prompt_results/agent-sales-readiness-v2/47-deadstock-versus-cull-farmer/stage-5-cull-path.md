# Stage 5 — Cull path

Does `sellLivestock` expose a real sale for a live cull, with `saleGateForHerd` enforcing eligibility?

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Handler | `registry-livestock.ts#sellLivestock` (2661-2991) | source-verified | Works |
| Sale gate wrapper | `livestock-sale-gate.ts#livestockSaleGate` (…582) | source-verified | Works |
| Core gate | `livestock-cohorts.ts#saleGateForHerd` (1703-1928) | source-verified | Works |
| Deadstock distinction | `isDeadAnimal` checks (cohorts 1736-1783; gate 602-619) | source-verified | Works |

## Trace

The cull path is the same live-head path audited in prompt 45: engine-priced, gated by standstill/quarantine/withdrawal/clinical-sickness/deadstock, and settled through the ledger. `saleGateForHerd` treats dead individuals as `DEADSTOCK_NOT_SALEABLE`, not as a cull.

## Agent view

- **Works:** a live cull is a real sale; a dead animal is distinguished from it.
- **Broken:** the cull observation and settlement quote still disagree (prompt 45 F45-2).
- **Fix:** see prompt 45.
