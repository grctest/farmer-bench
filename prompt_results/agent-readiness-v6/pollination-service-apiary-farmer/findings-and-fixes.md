# Findings and fixes - pollination-service apiary

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

Ranked: Critical, High, Medium, Low.

## F100-03 - Accept/cancel repeats the pollination booking-fee deposit (money mint)

- **Severity:** Critical
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` (`accept_contract` deposit at 438-509, `cancel_contract` at 265-316)
- **Why:** `accept_contract` posts `debit cash / credit custom_work` for the booking deposit (`490-509`), and `custom_work` is an income account (`engine/ledger.ts:84`). `cancel_contract` deletes the contract (`304-306`) and reverses nothing. Because the deleted contract is also what the `feePosted` duplicate guard (`424-437`) and the `DUPLICATE_YEAR` guard (`352-364`) inspect, the same offer can be accepted again while its window is still in the future. Each cycle increases cash and income with no delivered service. This is repeatable, not a one-off.
- **Exact fix:** In `cancel_contract`, post a reversing entry (`debit custom_work / credit cash`) for `contract.feeDepositCents` (cap at cash and carry any remainder as a payable, mirroring the fine paths), or refuse cancellation once the deposit is posted unless it is refunded. Additionally keep a retained cancelled marker so `accept_contract` cannot re-post a deposit for the same `offerId` in the same year.
- **Positive regression scenario:** accept an offer, post deposit D; cancel; assert cash and `custom_work` are both reduced by D and the offer cannot re-post a deposit.
- **Negative regression scenario:** accept, let the bloom window elapse, settle; assert exactly one deposit plus the delivery/booking settlement is posted and the contract is `settled`.

## F100-04 - Cancellation erases the contract and its settlement history

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`
- **Why:** `apiaryContracts.filter((candidate) => candidate.id !== contractId)` (`304-306`) removes the record entirely, so `inspect_contracts` cannot show that a contract was accepted and cancelled, and the deposit has no visible counterpart.
- **Exact fix:** Mark the contract `status: 'cancelled'` (and extend the invariant's status set) instead of deleting it; keep released seams out of the active set.
- **Positive regression scenario:** accept then cancel; `inspect_contracts` still lists the contract with `status: 'cancelled'`.
- **Negative regression scenario:** a cancelled contract is not counted by `activePollinationContractColonyIds`.

## Resolved / not findings

- **Prior F100-01 resolved:** the `rent-out` direction posts cash/custom_work with cash synced, and booking-fee settlement exists (`bees.ts:1649-1717`).
- **Prior F100-02 resolved:** `cancel_contract` is in the `invokeApiaryTool` routing set (`apiary.ts:23`).
- Fee authority is caller-independent (`calibrated-livestock.ts:420`).
