# Stage 2 — What it actually does vs what it only records

**Gate verdict: Fully functional** (source-verified).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `accept_contract` action on `manage_bees`. |
| Reachable | Pass | Requires an offer, living colonies and cash for the deposit. |
| Executed | Pass | Handler builds a contract, reserves colony IDs and writes seams. |
| Effective | Pass | Rented hives enter the flowering pollination factor. |
| Observable | Pass | `inspect_contracts` returns contracts; apiary observation projects seams. |
| Settled / durable | Partial | See stage 10 (payout differs from quote). |
| Repeatable | See stage 12. | |

## Trace

- **Tool / schema:** `manage_bees action=accept_contract` with `offerId`,
  `hiveCount`, optional `fieldId`/`cropId` (`registry-apiary-contracts.ts:318-322`).
- **Handler:** selects unreserved living colonies and binds their IDs
  (`registry-apiary-contracts.ts:400-423`); records
  `status: accepted`, `direction: rent-out`, `settlementRisk`, `feePosted`,
  `feeDepositCents`, `coverageShortfall` (`451-474`).
- **Apiary seams:** each colony's seam is set to the contracted field at
  signing (`477-489`), so delivery is not a paper record.
- **Engine mutation:** `activePollinationContractColonyIds`
  (`src/farmbench/engine/bees.ts:751-767`) excludes rented colonies from the
  on-farm pool (`agronomy.ts:1237-1244`) and `rentedHivesForField`
  (`bees.ts:805-831`) credits them to the field; the flowering pollination
  factor uses `onFarm + rented` (`agronomy.ts:1337-1356`). Harvest also uses
  rented foraging IDs (`crop-completion-harvest.ts:1085-1099`).
- **Scheduler / Night:** settlement in the apiary system Night pass
  (`bees.ts:1564-1870`).
- **Persisted state / invariants:**
  `state.apiaryContracts`, `state.apiarySeams`; validated by
  `assertApiaryContracts` (`invariants-livestock.ts:522-624`) and
  `assertApiarySeams` (`invariants-foundation.ts:46,552`).
- **Ledger / NAV:** 25% booking deposit posted at acceptance
  (`registry-apiary-contracts.ts:438-509`).
- **Source symbols:** `manageApiaryContracts`, `activePollinationContractColonyIds`,
  `rentedHivesForField`, `pollinationFactor`.
- **Evidence class:** source-verified; runtime not re-probed.

## Notes

A contract is not merely recorded: it reserves colony IDs, writes seams and
changes the pollination multiplier. Settlement quality is covered by stage 10
and finding BK-2.
