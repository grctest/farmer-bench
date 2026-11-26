# Stage 2 — Acquisition: cash, lease and used condition

The persona buys (`12,000.00` in cents) or leases the mulcher and expects one
cash debit, a unique yard machine, and a genuinely degraded used unit. All claims
are `source-verified` unless noted.

## Evidence matrix

| Claim | Source symbol / location | Class | Gate |
|---|---|---|---|
| `buy_machine` posts `equipment` debit / `cash` credit of catalog price once, then calls `buyMachine(..., cashAlreadyPosted:true)` | `tools/registry/machinery.ts:463-483`; `engine/equipment-acquisition.ts#buyMachine` (17-44) | source-verified | Executed / Settled |
| `buyMachine` refuses duplicate ids; tool derives id from `nextSequenceNumber` | `machinery.ts#nextMachineId` (82-90), duplicate check `359-363` | source-verified | Reachable / Settled |
| Used path: 630,000¢, condition 58, 2,000 h, lower resale/full basis | `machinery.ts:331-355,430-445`; `engine/machinery.ts#USED_MACHINE_CONDITION` (335) | source-verified | Effective |
| Used condition lowers rate factor and raises hazard | `machineWorkRateFactor` (machinery.ts:214-221), `breakdownHazard` (201-211) | source-verified | Effective |
| Lease debits 27,000¢ month 1 through `rent`/`cash` ledger and schedules 11 more payments | `machinery.ts:705-779`; `engine/finance.ts#issueTermLoan` for financed buy `409-415` | source-verified | Settled |
| `leaseMachineCostCents` is live but only as a readout (`totalLeaseCents`) | `machinery.ts:823`; `equipment-acquisition.ts#leaseMachineCostCents` (71-76) | source-verified | Observable |
| Catalog literals | `catalog/data/equipment.json:505-507` | committed-artifact | Exposed |

## Full trace

- **Public tool/action + exact schema.** `buy_machine` (`action: buy`, phase
  `M/A/E`, generated closed schema keys include `equipmentId`, `used`,
  `financed`, `options`, `machineId`); `lease_machine` (`action: lease`, same
  phase, keys `equipmentId`, `machineId`, `options`); `sell_machine`
  (`action: sell`). Schemas verified in `tools/input-schema-fallbacks.json`.
- **Registration / availability predicate.** Both are in
  `machineryToolEntries` (`tools/registry/machinery.ts:180`) at orders 44 and 68,
  assembled once into `TOOL_REGISTRY` (`tools/registry.ts:169`), visible to
  providers (`providerVisibleTools`, 520-522) and gated only by phase
  (`availableToolsForState`, 498-517). No opening-domain prerequisite applies.
- **Handler.** `buy_machine.invoke` at `machinery.ts:315-505`; `lease_machine.invoke`
  at `689-838`. Both fail closed on unknown equipment, duplicate machine id,
  insufficient cash, unknown factory option, and loan-limit breach.
- **Engine mutation.** `applyEffects` posts the balanced entry and recomputes
  `finance.cashCents` from the ledger; `buyMachine` appends one `MachineState`
  and records purchase basis via `recordPurchaseBasis`
  (`equipment-acquisition.ts:29-43`). Lease appends a machine with
  `purchaseCostCents: 0, resaleValueCents: 0, fullConditionValueCents: 0`
  (`machinery.ts:788-794`) and 11 `lease_payment` scheduled items (769-779).
- **Scheduler / Night caller.** None at acquisition; delivery is predicate-based
  via `machineDelivered` (`machinery.ts:379-398`) and the Night arrival notice
  `applyDeliveryNotices` (`machinery-system.ts:843-859`). The mulcher's lead time
  is 0, so it is yard-immediate.
- **Persisted state + invariants.** Machine id uniqueness and non-negative
  money sweep run in `assertStateInvariants` (`state/invariants.ts:795,896-903`);
  ledger balance via `assertLedgerBalanced` (`engine/ledger.ts`).
- **Observation / alert.** `get_machinery_status` returns purchase cost, resale,
  full-condition basis, `delivered`, `queuePosition` data from the buy/lease
  handlers (`machinery.ts:239-300,484-503,819-836`).
- **Ledger / NAV settlement.** Buy: `equipment` debit / `cash` credit exactly
  once (`machinery.ts:463-480`); `buyMachine` is invoked with
  `cashAlreadyPosted: true` (481-483), so no second cash mutation. Lease: `rent`
  debit / `cash` credit for 27,000¢ (`741-758`).
  `scoreFarmRun#computeDetailedNav` sums `machine.resaleValueCents`
  (`scoring.ts:461-462`), so the owned machine contributes once; a leased
  machine carries a zero carrying value.
- **Exact symbols:** `buy_machine`, `lease_machine`, `buyMachine`,
  `leaseMachineCostCents`, `USED_MACHINE_CONDITION`, `machineDelivered`,
  `applyDeliveryNotices`, `applyEffects`, `assertStateInvariants`,
  `computeDetailedNav`.
- **Evidence class:** source-verified; catalog prices are committed-artifact.

## Gate results

Exposed PASS · Reachable PASS (cash gate explicit) · Executed PASS · Effective
PASS (used path changes numbers, not just a label) · Observable PASS · Settled
PASS (single posting) · Repeatable PASS (id sequence prevents reuse).

**Stage verdict: fully functional.** No finding is raised. One informational
note (not a finding): `leaseMachineCostCents` only reports the 12-month total;
the actual charges are posted directly by the handler, so the helper is live but
is not the posting authority.
