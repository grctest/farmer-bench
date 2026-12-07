# Stage 6 — Emergencies

`set_labour_reserve` and `resolve_night_emergency` exposing `onCallHead`/`bondCents` and published emergency kinds, hours, wage and loss outcomes; the M/A/E phase contract, whether any Night system calls the resolver, bond accounting, caller-trusted wage/hours, and reassignment alternatives.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `set_labour_reserve` (`labor.ts:1498`), `resolve_night_emergency` (`:1562`) |
| Reachable | Pass | phase `M/A/E` |
| Executed | Pass | public tool validates kind, wage, hours and settles covered cost/losses (`labor.ts:1568-1748`) |
| Effective | Partial | Night caller resolves bond but posts no cost or loss (finding H-A) |
| Observable | Pass | notices `NIGHT_EMERGENCY_COVERED`/`LOSS` |
| Settled | Partial | bond is not escrowed at funding (H-C); public tool posts ledger |
| Repeatable | Pass | notice ids dedupe per day/kind |

## Per-stage trace

- **Tool / schema:** `set_labour_reserve` (`onCallHead`, `bondCents`), `resolve_night_emergency` (`kind`, `wageCentsPerHour`, `hoursNeeded`, `herdId`).
- **Registration / availability:** labor registry.
- **Handler:** `setLabourReserve`, `resolveNightEmergency` (`labour-management.ts:204`, `:273`).
- **Engine mutation:** `labourReserve` bond, notices, ledger (public tool only), livestock/product losses (public tool only).
- **Scheduler / Night caller:** `resolvePersistedNightEmergencies` inside `runNightDomainPasses` (`labor-system.ts:431-484`).
- **Persisted state / invariants:** `labourReserve`, notices; `assertFoundationSeams`.
- **Observation / alert:** emergency notices.
- **Ledger / NAV:** public tool posts; Night path does not.
- **Source symbols:** `[[src/farmbench/engine/labour-management.ts#setLabourReserve]]`, `[[src/farmbench/engine/labour-management.ts#resolveNightEmergency]]`, `[[src/farmbench/engine/labour-management.ts#reserveDrawCostCents]]`, `[[src/farmbench/engine/labor-system.ts#runNightDomainPasses]]`.
- **Evidence class:** source-verified.

## Key observations

- **H-01 is resolved:** a Night caller now exists (`labor-system.ts:454`).
- The Night caller passes no `wageCentsPerHour`, `hoursNeeded` or `loss`, then writes only `bondCents` and a notice. The overtime cost and the stock/product/repair loss priced by `resolveNightEmergency` are discarded, so the Night path is economically inert (H-A).
- Night triggers only `burst_pipe` and `cooler_failure` (`labor-system.ts:436-449`); `night_calving` is a published kind (`labour-management.ts:186-190`) with no trigger in this resolver (H-B).
- `set_labour_reserve` checks cash >= bond but posts no ledger entry and does not reduce cash (`labor.ts:1530-1547`), so the bond is a cap, not an isolated escrow (H-C).
- Reassignment alternatives exist (`assign_task` `labor.ts:1090`, `delegate_work_order` `delegation.ts:276`).

**Stage verdict: Partially functional.**
