# Single posting

**Verdict: GUARDED.** Cash posts once when the job opens; completion applies only the physical condition change and sets no new charge.

## Design intent

[[lat.md/finance.md#Ledger]]: every money movement is a balanced posting; `postLedgerEntry` rejects unbalanced entries. [[lat.md/crop-operations.md#Operation handlers]] describes the same per-id single-writer pattern for field work. The prompt expects "parts, labour and the condition change must post once per job."

## Source trace (source-verified)

- `src/farmbench/engine/shop.ts:314` `pay(state, clock, quoteCents, 'Repair job: <machineId>')` is the single cash posting; the posted state feeds both `withShop` and `machinery` (`:315-325`).
- `src/farmbench/engine/shop.ts:330` `completeRepairJob(state, jobId, clock)`: validates job existence (`NOT_FOUND`, `:338`), completion (`ALREADY_CONTAINED`, `:339`) and `readyOrdinal` (`NOT_READY`, `:341-343`).
- `:344-361` marks the job complete, calls `repairMachine(machine, job.conditionGain ?? 20, 0)` (`:348`), clears `outOfService`/`readyTick`, and resets engine-hour/odometer clocks only for a `service` job (`:353-359`).
- `:362-369` returns `data: { id: jobId, costCents: 0 }` — explicitly no second charge.
- `src/farmbench/engine/ledger.ts:223` `assertLedgerBalanced` guards every state check; `src/farmbench/tools/registry/shop.ts:92-99` routes the engine result code to the tool envelope.

## Observed state changes / rejection codes (source-derived)

- Open: one balanced ledger pair, one part decremented, job record appended, machine `outOfService` until `readyTick`.
- Complete before `readyDay`: `NOT_READY`, no state change. Complete twice: `ALREADY_CONTAINED`, no second condition gain and no cash.
- The quiet `costCents: 0` at completion is intentional and is the evidence that no double posting occurs. Score effect: NAV machinery bucket changes only through `repairMachine`'s `withRecomputedResale`, not through a second ledger credit.

## Assessment

Single-posting holds. No finding. `needs runtime confirmation` only for a concrete ledger-row count in a fixed-seed run.
