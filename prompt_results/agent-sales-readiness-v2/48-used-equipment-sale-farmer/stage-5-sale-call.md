# Stage 5 — Sale call

Call `sell_machine` through the dispatcher; confirm the engine quote is authoritative and a caller price is rejected.

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Tool entry | `tools/registry/machinery.ts` `sell_machine` (1445-1576) | source-verified | Exposed |
| Domain/phase | `domain: 'machinery'`, `phase: 'M/A/E'` (1446-1448) | source-verified | Reachable |
| Handler args | only `machineId` is read (1453) | source-verified | Engine quote authoritative |
| Caller price | never read; no `ignoredArgs` echo | source-verified | Ignored silently |
| Error codes | `UNKNOWN_MACHINE`, `LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE` (1457-1492) | source-verified | Specific |

## Trace

The dispatcher invokes the handler; it resolves the machine, refuses leased/lien/in-use cases, quotes from engine state, settles, and removes the machine. A caller-supplied price cannot influence proceeds because it is never read.

## Agent view

- **Works:** the engine quote is the only quote; no counterparty price path exists.
- **Broken:** a supplied price is not explicitly rejected or echoed (F48-5); the closed generated schema may reject unknown keys, but that was not verified.
- **Fix:** mirror `sellLivestockProduct` and return an explicit `INVALID_SALE`-style rejection for price keys, or echo them as ignored.
