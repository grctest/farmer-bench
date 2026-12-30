# Failure modes, economics, invariants and repeatability.

## Scope

Confirm the named failures are real and consequential: an unqualified operator, a grounded or out-of-fuel machine, an overdue service, a mismatched header, an out-of-window combine and a capacity shortfall. Reconcile a fixed-seed 365-day run through wages, fuel, service, contractor cost and harvest losses into `postLedgerEntry`, `scoreFarmRun` and `assertStateInvariants`. Repeat a second cycle to prove hours, condition, skill and certification state are durable, and prove guard paths fail safely without minting crop work or erasing cost. Report technical support and economic viability separately; do not infer role profitability from the scripted reference or one seed.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
|---|---|---|---|
| Exposed | `machinery.ts#machineGrounded`, `machineServiceOverdue`, `harvest.ts#headerMismatchOutcome`, `combineRotorLossPct`, `scheduler/index.ts` capacity shortfall | source-verified | Pass |
| Reachable | All named failure modes reachable via public tools (repair, maintenance, header config, combine settings, hire_contractor) | source-verified | Pass |
| Executed | Failures produce specific rejection codes / losses, not silent no-ops | source-verified | Pass |
| Effective | wages/fuel/service/contractor/harvest-loss all post to `postLedgerEntry`; `scoreFarmRun` includes machine resale + wages payable; `assertStateInvariants` validates per tick | source-verified | Pass |
| Observable | `observe.ts#buildObservation`, `observe-views.ts` expose condition/hours/fatigue/bad gates | source-verified | Pass |
| Settled | losses persist on lots/machines; guard paths fail without minting crop work or erasing cost | source-verified | Partial |
| Repeatable | 365-day durability not runtime-probed | not probed | Unknown |

## Failure-mode reconciliation (source-level)

| Failure | Consequence | Persisted | Consequence verified |
|---|---|---|---|
| Unqualified operator | `SPECIALTY_REQUIRED` / `INSUFFICIENT_SKILL` / `NOT_CERTIFIED` (no bind) | no state change | source-verified |
| Grounded machine | `MACHINE_OUT_OF_SERVICE` (condition < 40) | machine stays grounded | source-verified |
| Out-of-fuel machine | `FUEL_EMPTY` / dry draw pauses order, no wear | fuel not below reserve | source-verified |
| Overdue service | `DUE_SERVICE` refusal; Night maintenance debit | `engineHours`/clock reset | source-verified |
| Mismatched header | `IMPLEMENT_INCOMPATIBLE` or 18% loss when acknowledged | lot quantity/value | source-verified |
| Out-of-window combine | `COMBINE_SETTINGS_LOSS`, `combineLossApplied` | lot quantity/value | source-verified |
| Capacity shortfall | `CAPACITY_SHORTFALL` notice + queued order | order remains queued | source-verified |

## Ledger / scoring / invariant reconciliation

- `postLedgerEntry` is the single ledger writer for wages (via `pay_payroll`),
  fuel, service (`repairs`), contractor (`contractor_expense`) and harvest-loss
  effects.
- `scoreFarmRun` includes `machinery.machines[].resaleValueCents` and
  `labour.wagesPayableCents`/escrowed pay in obligations, so machine value and
  unpaid wages are scored.
- `runTick` calls `assertStateInvariants` each validated tick; the invariant hub
  covers unique worker ids, standing duty state and order/operator existence.
- **Repeatability:** a second 365-day cycle was not executed. Source inspection
  shows engine hours, condition, skill and certifications persist across the year
  boundary (state fields not reset at year roll), but durability is claimed only
  as source-verified, not runtime-probed.

## Outcome

**Partial (source-only).** Failure modes are real and consequential at source
level; economic viability and 365-day repeatability are not established without
a fixed-seed dispatcher run.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: partial
