# Stage 3 - Acceptance

## What works (source-verified)

- Accepting a contract validates the offer id (with a fallback key match), refuses a duplicate already-deposited contract (`DUPLICATE_YEAR`), requires enough cash for the 25% booking deposit, and selects living, healthy, unreserved colonies up to the hive count (`NO_LIVING_COLONIES` otherwise). It persists an `ApiaryPollinationContract` with fee, colony ids, window and risk.
- `activePollinationContractColonyIds` marks contracted colonies so harvest excludes them, and `requiredHivesPerAcre`/coverage shortfall are recorded.
- The invariant `assertApiaryContracts` validates that accepted contracts carry no settlement data and that settled ones recompute.

## Gaps for an agent

- **Acceptance relocates hives for free.** The contract simply claims colonies wherever they are; no movement, stress or transport cost is booked (`hiveMoveStress` is not applied), so a contract can be served by hives across the farm with no logistics (High - the prompt's caveat).
- Colony selection is arbitrary (`slice(0, hiveCount)`) rather than best-sited, and no drift exposure is checked at acceptance (Low).

## Fix

Require the contracted colonies to be at/near the target field (or book a real move with `hiveMoveStress` and transport cost) and select colonies by siting quality.
