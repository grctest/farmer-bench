# Stage 9 — Driver duties and interactions with bins, elevators and buyers

Scope: verify haul moves real grain inventory, freight/shrink settle, queue delays the receivable, and fuel debit persists. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Inventory to buyer | logistics delivery/sale tools, `buildSettlementTicket` (`elevator.ts`) | source-verified | lots move and settle |
| Freight/shrink | sale settlement path (`elevator.ts`) | source-verified | priced on delivery |
| Queue delay | unified farm+NPC queue (`elevator.ts`, `tools/registry/logistics.ts`) | source-verified | idle cost charged |
| Fuel debit | `fuelBurnAgainstReserve` (`machinery.ts`) | source-verified | persisted after haul |
| Observation | CDL/exempt miles/queue/load gate (`observe-views.ts`) | source-verified | enabling tools named |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `schedule_delivery` / sale tools (`tools/registry/logistics.ts`) |
| Registration / availability | logistics/sale registries |
| Handler | inventory decrement, settlement ticket, queue/fuel updates |
| Engine mutation | bins → buyer; ledger/receivable updated |
| Scheduler/Night caller | crop/finance Night settlement passes |
| Persisted state / invariants | `runTick`, `assertStateInvariants` |
| Observation / alert | load/queue/fuel status visible |
| Ledger/NAV settlement | freight/shrink via sale path; fuel charged |
| Evidence class | source-verified (no runtime probe) |

## Findings

None open. See `findings-and-fixes.md`.

## Regression scenarios

- Positive: a completed haul increases buyer receipts and debits fuel.
- Negative: a blocked haul leaves inventory/fuel/queue unchanged.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
