# Stage 3 — Sell pivot

Question: sell livestock and machines so collections shrink and ids are freed.

## What works

- Sale paths remove head/value through `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` and machine sales through `src/farmbench/engine/equipment-acquisition.ts#sellMachine`; both are tool-driven and ledger-settled (source-verified).
- Machine-id references (work orders, loans, auctions, scheduled items, program markers) are why `nextMachineId` scans them rather than just the live fleet (Stage 4).
- Movement history deliberately keeps the earliest purchase row even when trimmed (`appendHerdMovement`), so purchase proof survives a sale.

## What is broken or missing

- Many extended arrays shrink on settlement (scheduled items are filtered out in `coop-system.ts` lines 212/247/631/1095/1276 and the Night settlement passes), which frees length-derived suffixes (F1).

## Evidence

- Source-verified: `livestock-value.ts`; `equipment-acquisition.ts`; `coop-system.ts`.
