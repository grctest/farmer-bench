# Findings and fixes - pollination-service apiary

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

Ranked: Critical, High, Medium, Low.

## F100-03 - Accept/cancel repeats the pollination booking-fee deposit (money mint)

- **Severity:** Critical
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` (`accept_contract` deposit at 438-509, `cancel_contract` at 265-316)
- **Why:** `accept_contract` posts `debit cash / credit custom_work` for the booking deposit (`490-509`), and `custom_work` is an income account (`engine/ledger.ts:84`). `cancel_contract` deletes the contract (`304-306`) and reverses nothing. Because the deleted contract is also what the `feePosted` duplicate guard (`424-437`) and the `DUPLICATE_YEAR` guard (`352-364`) inspect, the same offer can be accepted again while its window is still in the future. Each cycle increases cash and income with no delivered service. This is repeatable, not a one-off.
- **Exact fix:** In `cancel_contract`, post a reversing entry (`debit custom_work / credit cash`) for `contract.feeDepositCents` (cap at cash and carry any remainder as a payable, mirroring the fine paths), or refuse cancellation once the deposit is posted unless it is refunded. Additionally keep a retained cancelled marker so `accept_contract` cannot re-post a deposit for the same `offerId` in the same year.
- **Re-verified:** `accept_contract` still posts cash debit / `custom_work` credit for `feeDepositCents` (`registry-apiary-contracts.ts:438-440`, `:490-509`); `custom_work` is an income account (`engine/ledger.ts:84`); `cancel_contract` still filters the contract out with no ledger entry (`:304-306`); the `feePosted` guard (`:424-437`) inspects only surviving contracts, and the `DUPLICATE_YEAR` guard (`:352-364`) is only reached when the offer is no longer current. Settlement pays `max(0, settlementCents - depositAppliedCents)` (`engine/bees.ts:1650-1676`), so a cancelled contract's deposit is never applied later. Confirmed Critical.
- **Fix assessment: Valid as written.** The retained-cancelled-marker half is the important one and overlaps F100-04's fix (keeping the record instead of deleting it makes both the `feePosted` and `DUPLICATE_YEAR` guards effective). Note the reversal must be posted at most once and should carry a once-key; `cancel_contract` on an already-cancelled contract must stay non-destructive.
- **Positive regression scenario:** accept an offer, post deposit D; cancel; assert cash and `custom_work` are both reduced by D and the offer cannot re-post a deposit.
- **Negative regression scenario:** accept, let the bloom window elapse, settle; assert exactly one deposit plus the delivery/booking settlement is posted and the contract is `settled`.

## F100-04 - Cancellation erases the contract and its settlement history

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`
- **Why:** `apiaryContracts.filter((candidate) => candidate.id !== contractId)` (`304-306`) removes the record entirely, so `inspect_contracts` cannot show that a contract was accepted and cancelled, and the deposit has no visible counterpart.
- **Exact fix:** Mark the contract `status: 'cancelled'` (and extend the invariant's status set) instead of deleting it; keep released seams out of the active set.
- **Re-verified:** `:304-306` still deletes the contract. Confirmed Low.
- **Improved fix:** Extending the status set alone will make `assertApiaryContracts` throw: the non-accepted branch (`invariants-livestock.ts:578-603`) treats every non-`accepted` status as settled and requires `fulfilledColonies`/`settlementCents` to match. Add a dedicated `cancelled` branch that requires no settlement fields (and validates `feeDepositCents` if kept), and keep `activePollinationContractColonyIds` filtering on `status === 'accepted'` (`bees.ts:760`), which already excludes cancelled contracts.
- **Positive regression scenario:** accept then cancel; `inspect_contracts` still lists the contract with `status: 'cancelled'`.
- **Negative regression scenario:** a cancelled contract is not counted by `activePollinationContractColonyIds`.

## Resolved / not findings

- **Prior F100-01 resolved:** the `rent-out` direction posts cash/custom_work with cash synced, and booking-fee settlement exists (`bees.ts:1649-1717`).
- **Prior F100-02 resolved:** `cancel_contract` is in the `invokeApiaryTool` routing set (`apiary.ts:23`).
- Fee authority is caller-independent (`calibrated-livestock.ts:420`).

## New findings (enhancement pass)

## NEW-01 - Cancelling a contract deletes the whole colony seam, erasing stand-plan, water-check and site fields

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` (cancel filter at `:297-300`; accept upsert at `:477-489`); seam writers `src/farmbench/tools/livestock/registry-apiary-upkeep.ts#upsertApiarySeam` (`:96-113`); seam readers `src/farmbench/engine/bees.ts#rentedHivesForField` (`:817-819`), `src/farmbench/engine/apiary-quality.ts:1166`.
- **Why:** At accept, the code overwrites only `fieldId` on an existing colony seam. At cancel it removes every seam whose `colonyId` belongs to the contract, regardless of who wrote the other seam attributes. Those attributes include `standPlanId`, `standId`, `waterCheckPassed` and `siteKind` (`registry-apiary-upkeep.ts:84-91`), so a cancel silently discards a hive-move plan, a water check and siting data that other tools persisted. The pre-contract `fieldId` binding is also lost rather than restored.
- **Exact fix:** Store the prior seam (or just the prior `fieldId`) on the contract at accept, and on cancel restore that prior value instead of filtering the seam out; never delete a seam that still carries non-contract attributes. If no prior seam existed, clear only the `fieldId` set by the contract.
- **Positive regression scenario:** place a colony with `standPlanId` and `waterCheckPassed`, accept a pollination contract for it, cancel; the seam still exists with the same stand plan, water check and site kind, and only the contract's field binding is reverted.
- **Negative regression scenario:** `rentedHivesForField` no longer credits the cancelled contract's colonies to the field, and `activePollinationContractColonyIds` excludes them.

## Enhancement pass summary

| ID | Disposition |
| --- | --- |
| F100-03 | Confirmed (Critical; source-verified) - fix Valid as written |
| F100-04 | Confirmed (Low; source-verified) - fix Needs improvement (invariant needs a cancelled branch) |
| F100-02 (prior) | Confirmed resolved - `cancel_contract` is routed (`apiary.ts:20-26`); the prompt's "still open" note is stale |
| NEW-01 | New (Medium, source-verified) |

Counts: confirmed 2, corrected 0, invalidated 0, new 1. Runtime not re-probed.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-APIARY-DEPOSIT` - Pollination deposit refunded once on cancel; re-accept refused. Source: `tools/livestock/registry-apiary-contracts.ts`. Test: `tests/unit/engine/enh-apiary-deposit.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
