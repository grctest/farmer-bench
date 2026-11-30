# Gate 9 — Settled and durable (planters/seeding)

Seed, fuel, repair, labour, crop inventory, receivables, liabilities and NAV post once and survive snapshots, replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | All mutating tools return new immutable state; rejections return codes with unchanged state | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`, `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` |
| Registration/availability predicate | Idempotency guards on scheduler completion, reflection retry, shop completion and replay | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (`completeReadyRepairs`), `src/farmbench/engine/shop.ts#completeRepairJob` |
| Handler | `checkMachineConfigure` validates before stamping; `applyCropWorkOrderCompletion` settles each order once | `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Seed consumption, wear, fuel, crop effects and soil writes apply to state copies exactly once per tick/order | `src/farmbench/engine/machinery.ts#applyMachineWear` |
| Scheduler/Night caller | `createSchedulerSystem` completion hooks post seed/fuel/wear/crop effects once per order | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` |
| Persisted state | Seed inventory, fuel, condition, soil, stands and ledger lines accumulate, never duplicate | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Observation/alert | Retried completions surface settled state rather than re-posting | `src/farmbench/engine/shop.ts#completeRepairJob` |
| Recovery action | Second repair claims, duplicate reseed and sale retries cannot double-consume seed or double-post effects | `src/farmbench/engine/machinery.ts#repairMachine`, `#auctionSettlement` |
| Buyer/disposal gate | Auction/collateral settlement consumes the settled ledger/seed/condition truth | `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Ledger/NAV settlement | `computeNav` / `forcedLiquidationNav` / `scoreFarmRun` read live state; replay reproduces rather than duplicates | `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun` |

Duplicate scheduler completion, reflection retry, shop completion and replay cannot
double-consume seed or double-post wear, fuel, repair, crop effects or NAV.

Verdict: **Fully functional**

Evidence class: source-verified
