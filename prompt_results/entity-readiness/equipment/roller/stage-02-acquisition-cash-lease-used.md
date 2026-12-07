# Stage 02 — Acquisition: cash, lease and used condition

**Stage question:** Does `buyMachine` debit 700000¢ once, refuse a second purchase, keep a live 15750¢ lease obligation, and make a used roller genuinely worse (condition 58, higher hazard) rather than a discount label?

**Evidence base:** source-verified. No runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Location | Evidence class | Verdict |
|---|---|---|---|
| Buy debits cash once / posts ledger | `src/farmbench/engine/equipment-acquisition.ts:63` (`buyMachine`); `tools/registry/machinery.ts:820` | source-verified | true |
| Second buy refused (not in starting fleet) | `tools/registry/machinery.ts:607-613` | source-verified | true |
| Lease 15,750¢/month, 12 months, repossessed | `tools/registry/machinery.ts:1653`; `engine/equipment-acquisition.ts:104` (`leaseMachineCostCents`) | source-verified | true |
| Used arrives condition 58 | `engine/machinery.ts:639` (`USED_MACHINE_CONDITION`) | source-verified | true |
| Lower condition -> higher hazard, lower rate | `engine/machinery.ts:317-328`, `:374-388` | source-verified | true |
| Invariants see balanced state | `engine/state/invariants.ts:117` | source-verified | true |

## Trace

`get_machinery_status` -> `buy_machine`/`lease_machine` -> catalog lookup, tier gate (T1 passes), cash/lease checks -> `applyEffects` posts ledger -> `buyMachine` appends machine (or lease schedules 11 payments) -> `assertStateInvariants` -> NAV.

## Specifics and gaps

- The roller is not in `starting_fleet`, so a second buy is refused with `DUPLICATE_EQUIPMENT`. This contradicts the prompt's "ROLLER-R-01 remains open" caveat; current source appears to have closed it.
- Leased kit carries no purchase equity and cannot be sold or auctioned.
