# Stage 10 — Settlement, ledger and NAV

**Stage verdict: Partially functional.** Settlement posts once at Night after `endDay`, is flowering/window gated, is integer-safe, and persists across ticks — but it books the fee as cash **revenue** to the farm and does not record the offer's risk string.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| One fee = `fee × fulfilled × feeFactor` (delivery) or `fee × colonies × 0.25` (booking) | source-verified | `bees.ts:1370-1380`; `apiary-booking-fee.ts:1` | PASS |
| Cash and NAV reflect it once | source-verified | Single `postLedgerEntry` per settlement batch (`bees.ts:1423-1441`); `finance.cashCents = accountBalanceCents(ledger,'cash')` (`:1511-1517`); scoring cash `scoring.ts:508` | PASS |
| Risk string recorded is the one earned | source-verified | No `settlementRisk` on contract (`bees.ts:263-285`); `deliveryBasis` recomputed at settlement (`bees.ts:1401-1406`) | **FAIL (BP-04)** |
| Flowering + window overlap gating before full fee | source-verified | `deliveredColonyIds` requires flowering, `bloomOverlapDays > 0`, live colony (`bees.ts:1322-1346`); overlap accumulated in-window (`1216-1227`) | PASS |
| Settlement integer-safe / no money mint | source-verified | `Number.isSafeInteger` guards (`bees.ts:1381-1385,1415-1417`); invariant recomputes expected settlement (`invariants-livestock.ts:470-494`) | PASS (bounded) |
| Persistence across `runTick` / year boundary | source-verified | `createApiarySystem` returns `apiaryContracts` (`bees.ts:1518`); `runTick` chains systems (`tick.ts:99-105`); year check `contract.yearIndex === completedClock.yearIndex` (`bees.ts:1316`) | PASS |
| Fee is a buyer cost | source-verified | `debit cash` → asset increases (`ledger.ts:208-210`; `bees.ts:1430-1432`) | **FAIL (BP-03)** |

## Full trace

- **Public tool/action + exact schema.** No settlement tool; settlement is system-driven at Night. Contract fields set at accept (`registry-apiary-contracts.ts:284-296`).
- **Registration/availability predicate.** Apiary system in standard set (`systems.ts:188`); `runTick` validates system set (`tick.ts:87-90`).
- **Handler.** Settlement block `bees.ts:1312-1441`; `postLedgerEntry` balanced double entry `ledger.ts:132-191`.
- **Engine mutation.** Contracts flipped to `status:'settled'` with `fulfilledColonies`, `settlementCents`, `settlementKind`, `feeFactor`, `deliveryBasis` (`bees.ts:1387-1413`); derived buyer standing refreshed (`:1418-1422`); beekeeper standing complaints on fallout (`:1442-1460`).
- **Scheduler/Night caller.** `endPhase` → `runTick` (`facade.ts:319`); Night validation (`facade.ts:305-311`).
- **Persisted state + invariants.** `assertApiaryContracts` settlement-shape checks (`invariants-livestock.ts:470-494`); called `invariants.ts:119`.
- **Observation/alert.** Settlement fields read via `inspect_contracts` (`registry-apiary-contracts.ts:192-198`) and per-colony join (`observe-views.ts:1831-1845`).
- **Ledger/NAV settlement.** `Settle apiary pollination contracts` posting (`bees.ts:1427`); cash credited to farm; scoring `apiary` NAV is colony values only (`scoring.ts:482-485`), contracts are not a separate asset/liability.
- **Evidence class:** source-verified; runtime not re-probed.

## Findings

- **BP-03 (High)** — fee direction inverted (cash inflow). **BP-04 (Medium)** — risk string not persisted.
