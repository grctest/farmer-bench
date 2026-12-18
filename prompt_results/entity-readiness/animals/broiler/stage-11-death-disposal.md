# Stage 11 - Death, disposal and disease failure

**Verdict: partially functional.** Routine mortality settles through the one mortality path and deadstock is gated, but HPAI containment is bypassable, the control zone dies with the herd, the pickup chore does not clear the disposal clock, and the disposal settlement set is bounded. Findings: **BR-17 (High), BR-19 (High), BR-09 (Medium), BR-15 (Low), BR-14 (Low), BR-23 (Low)**.

Run identity as in `README.md`; no run was executed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_livestock action=depopulate/report_disease/call_vet`, `manage_predation action=dispose`, `perform_species_chore chore=mortality_pickup`. |
| Reachable | pass | Depopulation needs an active reportable standstill; disposal tools are on the predation surface. |
| Executed | pass | `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` settles integer head loss with debt; `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` writes book value down; `depopulateFollowup` plans and settles. |
| Effective | partial | Routine mortality works (broiler cohort rate 0.0007/day, near-market x1.3). HPAI is effective as a quarantine, but a vet call clears it (BR-17), and the 6.2-mile zone disappears when the index herd is depopulated (BR-19). |
| Observable | partial | `HERD_ATTRITION`, `PREDATION_EVENT`, `DEAD_STOCK_OVERDUE`, standstill status are published; no HPAI alert directs reporting. |
| Settled | pass | Indemnity posts cash/gov_payments against a write-off; disposal posts fees; mortality writes off herd value. |
| Repeatable | partial | The disposal idempotency set can roll over on very large death counts (BR-15); the `enableDisposalCompounding` flag is dead (BR-14). |

## Trace

| Step | Exact source symbol | Evidence class | Detail |
|---|---|---|---|
| Tool/schema | `manage_livestock` (`depopulate`, `report_disease`), `manage_predation` (`dispose`), `perform_species_chore` | source-verified | `all: true` is honoured by the handler but absent from the provider schema (BR-23). |
| Availability | herd present. | source-verified | - |
| Handler | `src/farmbench/tools/livestock/registry-livestock-followups.ts#depopulateFollowup`, `#reportDiseaseFollowup`; `src/farmbench/engine/livestock-reportable.ts#depopulationPlan` | source-verified | HPAI report requires a live outbreak record or approved evidence; the depopulation plan requires an active reportable standstill and a non-empty reason. |
| Engine mutation | `disease`, `controlZoneMiles`, `standstillRadiusMiles`, head/value removal | source-verified | Whole-herd depopulation splices the herd row.
| Scheduler/Night caller | `advanceHerdDisease` (disease ageing and natural HPAI draw), `advanceDisposalCompounding` (finance Night), `advancePredationNight` | source-verified | Natural HPAI does not set the zone.
| Persisted state/invariants | `disposalCompoundedMovementIds`, dead-stock deadline gate, herd disease bounds | source-verified | Invariants prevent a zero-head herd from carrying a guardian walk stamp; no invariant keeps the control zone alive.
| Observation | `standstillStatus`, `deadStockDisposalGate`, `predationAlerts` | source-verified | - |
| Ledger/NAV | indemnity (cash/gov_payments), disposal fees, write-offs, compounding fines | source-verified | Indemnity = 50% of removed book value, forfeited on evasion.

## Findings

- **BR-17 (High)** - vet call clears HPAI and the zone.
- **BR-19 (High)** - control zone vanishes with the index herd.
- **BR-09 (Medium)** - mortality pickup does not clear the disposal clock.
- **BR-15 (Low)** - 512-key settlement set roll-over.
- **BR-14 (Low)** - dead `enableDisposalCompounding` flag.
- **BR-23 (Low)** - provider schema omits `all` for depopulate.

## Notes

- Routine mortality removes birds from inventory through `settleMortality` -> `updateLivestock`; the herd-level death movement feeds the disposal clock.
- A depopulated herd cannot continue to gain or be sold: the herd row is removed and any survivors would still be under quarantine.
- A withdrawn or diseased batch cannot be rerouted to a live outlet; the shared gate blocks before cash or head moves.
- HPAI indemnity is once per removed head, so split depopulations sum to the same 50% of value rather than paying twice for one bird.
- Not re-probed: an actual depopulation or disposal.
