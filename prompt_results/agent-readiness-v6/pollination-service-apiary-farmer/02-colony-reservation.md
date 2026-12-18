# Stage 2 — Colony reservation

**Classification: fully functional.** Accepted contracts reserve living colonies onto the field, and cancellation or post-loss reconciliation frees them. A record without a colony move was explicitly checked: `accept_contract` stamps both the contract's `colonyIds` and `apiarySeams` field placements, and every consumer derives reservation from those persisted ids rather than caller labels. No finding at this stage.

## Complete trace

| Step | Current reality (exact symbol / line) | Evidence class |
| --- | --- | --- |
| Public tool / action | `manage_bees action=accept_contract` (selects living, unreserved colonies), `action=cancel_contract`, `action=inspect_contracts`; routed by `src/farmbench/tools/livestock/apiary.ts#invokeApiaryTool:20-27` into `registry-apiary-contracts.ts#manageApiaryContracts`. | source-verified |
| Exact schema | `offerId`, `hiveCount`, `fieldId`/`field_id`, `cropId`/`crop_id`, `contractId`/`contract_id` admitted by `input-schema-fallbacks.ts#fallbackArgKeysFor:1401-1420` + `COMMON_TOOL_ARG_KEYS:1199-…`; `hiveCount` validated `Number.isSafeInteger && > 0` (`registry-apiary-contracts.ts:414-420`) and `<= offer.maxHives` (`:421-427`). | source-verified + committed-artifact |
| Registration / availability | Single `manage_bees` entry in `apiaryToolEntries` (`apiary.ts:42-55`), admitted by `availableToolsForState` (`tools/registry.ts:1054-1088`) in M/A/E; no livestock-only gate. | source-verified |
| Handler | `accept_contract` (`:346-579`): `reserved` set built from prior accepted contracts of the same year (`:428-435`); `colonyIds` = living (`population > 0 && healthPct > 0`), unreserved colonies sliced to `hiveCount` (`:436-451`); `NO_LIVING_COLONIES` if short. `cancel_contract` (`:255-345`) releases `new Set(contract.colonyIds)` by filtering them out of `apiarySeams` (`:287-290`) and removes the contract (`:331-333`). | source-verified |
| Engine mutation | Contract carries `colonyIds` and (when a field offer) `fieldId`/`cropId` (`:481-504`); seams stamped with `fieldId` for each colony (`:507-519`); `direction: 'rent-out'` (`:491`). Winter loss reconciles contracts in `src/farmbench/engine/bees.ts#createApiarySystem` via `reconcileApiaryContractsAfterColonyLoss` (`:1892-1908`, `:2085`, `:2149`) with a once-keyed deposit reversal (`:1015-1023`) and `APIARY_CONTRACT_CANCELLED` notice (`:1044`). | source-verified |
| Scheduler / Night caller | `createApiarySystem` runs each tick (`systems.ts:186`) and accumulates `bloomOverlapDays` only when a reserved colony's seam field is flowering (`bees.ts:1559-1580`); settlement consumes `contract.colonyIds` at Night (`:1703-1737`). | source-verified |
| Persisted state / invariants | `assertApiaryContracts` (`invariants-livestock.ts:763-864`) requires non-empty unique colony ids, live colonies for `accepted` status (`:797-812`), and rejects overlapping accepted contracts sharing a colony (`:851-864`); called from `assertStateInvariants` (`invariants.ts:165`). | source-verified |
| Observation / alert | `isColonyReservedForPollination` gates honey harvest (`tools/livestock/registry-apiary-harvest.ts:93-95`) and bees actions (`registry-livestock-bees-actions.ts:993`); `deriveApiaryBuyerStanding` counts settled/missed contracts (`engine/specialty-contracts.ts:136-168`); apiary status publishes colony/seam/contract counts (`tools/registry/diversification.ts:442-452`). | source-verified |
| Ledger / NAV settlement | Reservation itself is non-cash; the once-keyed deposit at acceptance (`registry-apiary-contracts.ts:520-540`) and refund at cancellation (`:295-318`) keep cash and `custom_work` balanced; NAV apiary bucket is read at `tools/registry/observability.ts:1406` (`nav.apiary`). | source-verified |

## Evidence matrix

| Claim | Check | Result | Class |
| --- | --- | --- | --- |
| Reservation is persisted, not a caller label | `colonyIds` on contract + `apiarySeams` written by `accept_contract` | Pass | source-verified |
| Freeing on cancellation | `cancel_contract` filters seams by released set and drops contract | Pass | source-verified |
| Reserved colonies blocked from honey sale | `registry-apiary-harvest.ts` calls `activePollinationContractColonyIds` | Pass | source-verified |
| Lost colonies reconciled, not dangling | `reconcileApiaryContractsAfterColonyLoss` + once-keyed refund + notice | Pass | source-verified |
| Duplicate reservation impossible | invariant overlap check on accepted contracts sharing a colony | Pass | source-verified |
| Calendar-fallback contracts also reserve | `accept_contract` colony selection is independent of `offer.fieldId` (`:436-451`) | Pass (see PS-01 in stage 4 for the delivery consequence) | source-verified |

## Notes

- Reservation uses `activePollinationContractColonyIds` (`bees.ts:749-765`), which filters `status === 'accepted'`, matching year and `[startDay, endDay]`. It intentionally does not check `direction`; current source creates only `direction: 'rent-out'` contracts (`registry-apiary-contracts.ts:491`), so no rent-in reservation exists to confuse the gate. **source-verified**
- The reservation genuinely removes colonies from the on-farm honey/pollination pool: `effectiveHives(state.apiary, rentedColonyIds)` (`agronomy.ts:1291`) and `effectiveHives(apiary, foragingColonyIds)` (`crop-completion-harvest.ts:233`) exclude them. This is what makes "colonies rented out, no honey" coherent — with the caveat in PS-01 when there is no field to receive the service.
