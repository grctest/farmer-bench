# Gate 9 — Settled and durable

Verdict: **Partially verified**.

Asset repair posts one `structures`/`cash` entry (`tools/registry/infrastructure.ts:145`); structure repair posts one `repairs`/`cash` entry and clears linked storage failure only at 100 (`tools/registry/machinery-repair.ts:520-541`); tile repair posts one entry and completes a bound work order (`tools/registry/infrastructure.ts:990-1032`). NAV is `computeNav` (`engine/scoring.ts:777`).

Construct idempotency stamps (`lastConstructWorkOrderId`/`lastConstructMachineId`) are read as a precondition (`tools/registry/machinery-repair.ts:430-437`); their replay behaviour was not executed.
