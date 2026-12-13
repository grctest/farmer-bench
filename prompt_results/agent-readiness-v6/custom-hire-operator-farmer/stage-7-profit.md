# Stage 7 - Profit and repeatability

Whether a service year repays machinery, fuel, upkeep, travel, labour, cancellations and late liabilities within ancillary caps; second job cycle; terminal ledger/NAV/invariants. Evidence **source-verified**; no run executed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Revenue | Published rate x units, capped per phase and season, net of engine liability | `src/farmbench/engine/custom-job-market.ts#acceptCustomJob`; `src/farmbench/engine/ancillary-income.ts#cappedAncillaryIncomeCents` | source-verified | Pass |
| Direct costs | Machinery purchase/lease, fuel, maintenance, repair, parts and bay time all post to the ledger | `src/farmbench/engine/equipment-acquisition.ts#buyMachine`; `machinery.ts#machineFuelBurnL`; `shop.ts#completeRepairJob` | source-verified | Pass |
| Upkeep/travel | Machine wear and work-order settlement price the operating cost of each job | `machinery.ts#applyMachineWear`; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | source-verified | Pass |
| Labour | Owner hours are bounded and checked; a job that exceeds available hours is refused | `custom-job-market.ts#customJobOwnerHours` | source-verified | Pass |
| Late/failed | Liability is engine-derived and capped at revenue; standing also falls | `custom-job-market.ts:416-427` | source-verified | Pass |
| Cancellation | Locked bookings forfeit the 25% penalty | `contractor-capacity.ts#cancellationPenaltyFromCostCents` | source-verified | Pass |
| Ancillary caps | Season and phase caps apply to custom work and to the ancillary income tool | `ancillary-income.ts#phaseAncillaryCapCents`, `#cappedAncillaryIncomeCents`, `#ancillaryDominanceGuard` | source-verified | Pass |
| Second cycle | Offers regenerate from state each day/season and accepted ids are idempotent, so a second job repeats the path without double-paying | `custom-job-market.ts#publishedCustomJobOffers`, `#acceptCustomJob` | source-verified | Pass |
| Ledger/NAV | Every settlement posts a balanced entry and refreshes cash from the ledger; machinery and receivables feed NAV | `custom-job-market.ts:498-521`; `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | Pass |
| Invariants | Machinery, community and scheduled-item seams are validated each tick | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Pass |
| 365-day terminal run | No fixed-seed persona run was executed; no terminal state, profit or NAV is claimed | - | not re-probed | Not verifiable |

## Economic result

**Not verifiable.** Revenue and every cost have engine-owned ledger paths, but a season's net cannot be established without an executed fixed-seed run. The reference farm is not this persona.
