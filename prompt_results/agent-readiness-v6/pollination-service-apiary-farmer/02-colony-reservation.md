# 2. Colony reservation

**Stage verdict: functional for the core reserve/release contract, with medium caveats.**

`accept_contract` selects live unreserved colonies, writes a field binding into `apiarySeams`,
and persists them in `apiaryContracts`. `activePollinationContractColonyIds` and
`isColonyReservedForPollination` make the reservation live for pollination, honey exclusion and
colony exit. `cancel_contract` frees the colonies and removes the field binding; winter loss
reconciles contracts and frees seams. Two medium caveats remain: a cross-year acceptance can
overwrite the single seam and an active contract's field binding (`PS-03`), and a `reposition`
can rebind a reserved colony's seam mid-contract (`PS-04`).

## Evidence matrix

| Gate | Public tool / action | Schema / registration | Handler | Engine mutation | Scheduler / Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `manage_bees` `accept_contract` | `offerId`, `hiveCount`, optional `fieldId`; `fieldId` is the binding target when the offer has no field | `manageApiaryContracts` accept branch | picks `hiveCount` live, healthy, unreserved colonies; appends `ApiaryPollinationContract` | none; synchronous | `apiaryContracts[]`; `apiarySeams[]`; reservation is an accepted contract's `colonyIds` | response lists `colonyIds`, `fieldId`, `settlementDueDay`; observation shows `contractId`, `contractFieldId`, `contractStatus`, `contractDaysRemaining` | internal: 0; non-internal: booking deposit | `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`; `src/farmbench/engine/bees.ts#ApiaryPollinationContract` | source-verified |
| Exposed | `manage_bees` `cancel_contract` | `contractId`; optional `cancelFeeCents` echoed | cancel branch | deletes the accepted contract, releases its colony seams, reverses a posted deposit once | none | invariant passes after removal | `CONTRACT_CANCELLED` with `feePolicy` and `refundedCents` | once-keyed refund `custom_work`/`cash` | `src/farmbench/tools/livestock/registry-apiary-contracts.ts` cancel branch; `src/farmbench/engine/apiary-booking-fee.ts#pollinationDepositRefundOnceKey` | source-verified |
| Reachable | recovery/deadline | read via observation and `inspect_contracts` | observation projection | none | `createApiarySystem` settles at `endDay` night | `contractDaysRemaining`, `contractSettlementDue`, `contractSettlementNotice` | `observe-views.ts` exposes contract evidence per colony | none | `src/farmbench/engine/observe-views.ts#projectApiaryBlocks` (contract block) | source-verified |
| Executed | reservation read | — | `activePollinationContractColonyIds(contracts, year, day)` | none | called in `createApiarySystem`, `agronomy`, `crop-completion-harvest`, `apiary-harvest-capacity`, observability | returns Set of colony ids for accepted contracts whose window contains `day` | pollination/forage readouts consume it | — | `src/farmbench/engine/bees.ts#activePollinationContractColonyIds` | source-verified |
| Executed | colony exit gate | `dispose_colony`, `sell_hive`, `split`, `reposition`, `place` | `disposeColony`, `sellHiveColony`, `isColonyReservedForPollination` | refuses reserved colonies unless a contract review/cancel is done | none | `CONTRACT_REVIEW_REQUIRED`; `hasContract` in observation | `enablingTool: manage_bees action=cancel_contract` | no posting on refusal | `src/farmbench/engine/bees.ts#isColonyReservedForPollination`; `#disposeColony`; `#sellHiveColony` | source-verified |
| Effective | field binding | seam written at accept | accept branch writes `{ colonyId, fieldId }` or updates an existing seam | `rentedHivesForField` only counts colonies whose seam points at the field | `agronomy` flowering tick and harvest call `rentedHivesForField` | `assertApiarySeams` validates seam colony/field refs | field pollination readouts include rented hive credit | no ledger change | `src/farmbench/engine/bees.ts#rentedHivesForField`; `src/farmbench/engine/agronomy.ts`; `src/farmbench/engine/state/invariants-foundation.ts#assertApiarySeams` | source-verified |
| Effective | no honey while rented | — | `createApiarySystem` nectar-flow branch | sets `nectarFlow: 0` for `rentedColonyIds` | Night apiary system | `rentedColonyIds` set from active accepted contracts | observation shows the active contract | no honey inventory created | `src/farmbench/engine/bees.ts#createApiarySystem`; `src/farmbench/engine/apiary-harvest-capacity.ts` | source-verified |
| Observable & recoverable | winter loss / colony loss | — | `reconcileApiaryContractsAfterColonyLoss` | removes accepted contracts naming lost colonies; releases their seams; refunds deposit once | Night apiary system | `assertApiaryContracts` remains valid because only accepted contracts need live colonies | `APIARY_CONTRACT_CANCELLED` + `APIARY_WINTER_LOSS` notices | once-keyed refund | `src/farmbench/engine/bees.ts#createApiarySystem` (reconcile); `src/farmbench/engine/bees.ts#reconcileApiaryContractsAfterColonyLoss` | source-verified |
| Settled & durable | reservation lifecycle | contract accepted → settled | `createApiarySystem` | `accepted` → `settled` at `endDay` night; colony ids are retained as settled history | Night | `assertApiaryContracts` allows departed colony ids once settled | `pollinationDelivered`, `fulfilledColonies`, `settlementNote` | once-keyed settlement | `src/farmbench/engine/bees.ts#createApiarySystem`; `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` | source-verified |
| Repeatable | next year | offers skip years with an accepted contract | `pollinationOffers`; accept | year-scoped reservation (`prior.yearIndex === offer.yearIndex`) | — | potential cross-year seam collision (`PS-03`) | fresh offers for next year | — | `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers`; `src/farmbench/engine/bees.ts#activePollinationContractColonyIds` | source-verified |

## Trace detail

- **Selection.** `accept_contract` filters `state.apiary` to colonies with positive population and
  positive health, removes ids reserved by an accepted contract in the same `offer.yearIndex`,
  slices to `hiveCount`, and returns `NO_LIVING_COLONIES` if fewer are available. It rejects
  `hiveCount <= 0` or non-integral values and `hiveCount > offer.maxHives`.
- **Record without a move.** Any successful acceptance writes a seam for every contracted colony:
  an existing seam gets `fieldId` updated, otherwise `{ colonyId, fieldId: bindingFieldId }` is
  appended. The source contains no successful accept path that leaves a colony unbound. The
  invariant `assertApiarySeams` validates the persisted seam shape and field/colony references.
- **Window semantics.** `activePollinationContractColonyIds` selects accepted contracts with the
  matching `yearIndex` and `day` inside `[startDay, endDay]`. The breeding/forage/harvest and
  honey-exclusion paths all use this one helper. `isColonyReservedForPollination` is broader: it
  blocks exit for any accepted contract regardless of whether the day is inside the window.
- **Release.** `cancel_contract` removes the selected contract from `apiaryContracts`, strips
  `fieldId` from each released colony's seam (dropping a bare `{colonyId, fieldId}` seam) and
  reverses a posted deposit with `pollinationDepositRefundOnceKey`. Winter loss uses
  `reconcileApiaryContractsAfterColonyLoss` to cancel contracts naming removed colonies, release
  their seams, reverse deposits once and emit notices. `disposeColony` and `sellHiveColony` refuse
  reserved colonies with `CONTRACT_REVIEW_REQUIRED` and point at `cancel_contract`.
- **Observation.** The apiary projection exposes `contractId`, `contractStatus`, `contractDirection`,
  `contractFieldId`, `contractCropId`, `contractEndDay`, `contractDaysRemaining`,
  `contractSettlementDue`, `contractSettlementNotice`, and settlement fields. These reads derive
  from persisted contracts; there is no caller-supplied contract state.
- **Caveats.** (1) `accept_contract` reserves colonies only against accepted contracts in the same
  `yearIndex`; a next-year contract can be accepted with the same colony and overwrite its single
  seam (`PS-03`). (2) `manageBeesReposition` can update the seam field for a reserved colony
  without checking that the new field matches the accepted contract (`PS-04`).

## Stage gates

- Exposed: **yes** — `accept_contract`, `cancel_contract` and their inputs are admitted.
- Reachable: **yes** — from established colonies and the opening state.
- Executed: **yes** — acceptance writes both contracts and seams; cancellation and winter loss
  release them; the Night system consumes the same helpers.
- Effective: **yes for reservation and field binding**; the paid-fee consequence is unreachable
  (`PS-02`).
- Observable & recoverable: **yes** — countdown, settlement due notice and contract review gates.
- Settled & durable: **yes** — persisted contract history and invariants; cross-year caveat
  `PS-03`.
- Repeatable: **partial** — year-scoped reservations and seam overwrite can detach an active
  contract (`PS-03`).

## Findings touching this stage

- [PS-03](findings-and-fixes.md#ps-03--medium--cross-year-acceptance-and-single-seam-overwrite)
- [PS-04](findings-and-fixes.md#ps-04--medium--reposition-can-rebind-a-reserved-colonys-seam)


---

## Post-remediation status (2026-12-31)

All findings touching this stage are implemented and verified; see the implementation status table in [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31) and the commands in [verification.md](verification.md#post-remediation-verification-2026-12-31).
