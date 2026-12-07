# Stage 4 — Standstill gate

`saleGateForHerd`: does it block an ineligible cull, or only emit an advisory notice?

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Core gate | `livestock-cohorts.ts#saleGateForHerd` (1703-1928) | source-verified | Works |
| Live wrapper | `livestock-sale-gate.ts#livestockSaleGate` (…582) | source-verified | Works |
| Standstill enforcement | `arrivalStandstill` at livestock-sale-gate.ts:450-464 | source-verified | Works |
| Standstill radius | livestock-sale-gate.ts:540-553 | source-verified | Works |
| Quarantine | livestock-sale-gate.ts:465-487 | source-verified | Works |
| `gateContext` param | livestock-cohorts.ts:1713, 1795-1800 | source-verified | Dead branch |

## Trace

`sellLivestock` calls `liveHeadSaleGateBlock` → `livestockSaleGate` (registry-livestock.ts:2599-2605, 2777-2779) before any cash or inventory change. The wrapper refuses on clinical sickness, arrival standstill, quarantine, premises standstill radius, withdrawal, and deadstock. The `gateContext` branch inside `saleGateForHerd` (cohorts 1794-1811) is never reached because no caller passes `movements`/`clockOrdinal`; standstill is enforced separately at livestock-sale-gate.ts:450.

## Agent view

- **Works:** the gate genuinely blocks and returns specific codes (`STANDSTILL_BLOCK`, `QUARANTINE_BLOCK`, `WITHDRAWAL_ACTIVE`, …) with `daysRemaining` and `enablingTool`.
- **Broken:** a duplicated, unreachable standstill branch in `saleGateForHerd` invites drift if someone later passes `gateContext`.
- **Fix:** delete the `gateContext` parameter/branch or make the wrapper pass it and remove the duplicate check.
