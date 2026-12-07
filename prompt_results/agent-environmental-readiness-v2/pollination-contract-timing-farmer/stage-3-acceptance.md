# Stage 3 - Acceptance

**Agent goal:** `accept_contract` creates a live, tracked contract.

## Evidence matrix

| Field | Evidence |
|---|---|
| Tool / schema | `manage_bees action=accept_contract` (`offerId`, `hiveCount`) |
| Registration / availability | `src/farmbench/tools/livestock/apiary.ts:20` |
| Handler | `manageApiaryContracts` (`registry-apiary-contracts.ts:318`) |
| Engine mutation | appends `ApiaryPollinationContract`, reserves colony ids, rewrites `apiarySeams`, posts deposit |
| Scheduler / Night caller | reserve set read by `activePollinationContractColonyIds` (`src/farmbench/engine/bees.ts:751`) |
| Persisted state / invariants | contract status `accepted`, `feePosted`, `feeDepositCents`, seam `fieldId` |
| Observation / alert | returns contract, seams, `settlementDueDay`, deposit |
| Ledger / NAV | deposit posts `cash` debit / `custom_work` credit (`registry-apiary-contracts.ts:490`) |
| Source symbol | `src/farmbench/tools/livestock/registry-apiary-contracts.ts:451` |
| Evidence class | source-verified |

## Trace

Acceptance checks the offer still exists (else `STALE_OFFER` with a fresh id), rejects a started
window, validates `hiveCount <= maxHives`, reserves healthy live colonies, and requires a deposit
amount of cash (`:441`). It then writes the contract and, for every selected colony, sets the
seam `fieldId` to the contracted field (`:475`).

That seam rewrite is a free hive relocation: no `repositionCost`, no `hiveMoveStress`, and no
`requireStandPlan` gate (that gate only runs in `place`/`reposition`,
`src/farmbench/tools/livestock/registry-apiary-upkeep.ts:119`) (F38-1).

The deposit posting is `cash` debit (an inflow in this chart, as in the pollination-income posting
at `src/farmbench/engine/bees.ts:1745`) yet the gate refuses when cash is *below* the deposit
(F38-2).

## Stage gates

- Exposed: yes.
- Reachable: yes.
- Executed: yes.
- Effective: yes, contract and seams persist.
- Observable/recoverable: cancel before window end releases colonies.
- Settled/durable: persisted.
- Repeatable/economical: one accepted contract per year.

**Verdict: functional**, with relocation and deposit-direction findings.
