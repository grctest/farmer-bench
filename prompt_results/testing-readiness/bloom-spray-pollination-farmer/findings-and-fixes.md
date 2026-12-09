# Findings and fixes

Ranked by severity. Fixed setup: seed 42, current ruleset, opening scenario
"standard diversified farm", horizon 365 days. Runtime not re-probed.

No findings.

The five behaviours the prompt targets were traced to live, state-derived code
and all hold:

1. Bloom breach is derived from persisted spray work orders, not a caller
   label (`src/farmbench/engine/apiary-gates.ts:144-175`), and is recorded on
   the settled contract (`src/farmbench/engine/bees.ts:1683-1715`).
2. The booking fee share is the documented 25% (`apiary-booking-fee.ts:1-2`),
   shared by deposit, settlement and the invariant.
3. `pollinationFactor` depends on real hive coverage, not a contract flag
   (`bees.ts:690-715`).
4. Storage conditions downgrade honey (`apiary-quality.ts:339-392`) and the
   downgrade reaches the harvest lot (`registry-apiary-harvest.ts:271-285`).
5. Settlement payable is capped by the engine quote (`market-sale-paths.ts:674-689`),
   so a premium cannot survive a breach and downgrade.

Non-finding observation: a bloom-spray breach with zero delivered colonies
records `bloomSpray` but does not further dock the 25% booking share. This is
the documented intent ([[livestock#Apiary#Pollination booking-fee fallback]],
`lat.md/livestock.md:67-73`), not a gap.

## New findings (enhancement pass)

### NEW-01 - Accept/cancel repeats the pollination booking-fee deposit

- **Severity:** High
- **Evidence class:** source-verified
- **File/symbol:** [[src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts]]
  (`accept_contract` deposit at lines 438-509; `cancel_contract` at lines 265-316),
  [[src/farmbench/engine/bees.ts]] settlement at lines 1650-1676,
  [[src/farmbench/engine/apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE]]
- **Why:** accepting a pollination offer posts the 25% booking deposit as cash debit / `custom_work` credit
  (`registry-apiary-contracts.ts:438-440`, `490-509`). Cancelling deletes the contract and releases the
  colonies with `cancellationFeeCents: 0` and no reversing ledger entry (`:265-316`). Because the offer list
  only shifts to the next year while a contract row exists (`:159-161`), cancelling makes the same offer (and
  its `feePosted` duplicate guard, `:424-437`) reappear, so accept -> cancel -> accept can repeat and mint
  another 25% deposit each cycle. This shares its root cause with `F100-03` in
  `agent-readiness-v6/pollination-service-apiary`; fix the shared handler once, not per report.
- **Exact fix:** on cancel, reverse the unearned deposit (`custom_work` debit / cash credit) or carry the
  deposit forward against the same offer/year with a persistent once-key; alternatively keep the cancelled
  contract row (status `cancelled`) so `feePosted` still blocks a second accept for that offer.
- **Positive regression:** accept, cancel, accept the same offer again -> the second accept pays no new
  deposit (or the first is reversed), and cash is unchanged net.
- **Negative regression:** accept then settle with zero delivered colonies -> settlement is the 25% booking
  share and `nightPayableCents` is 0 (no double payment); a genuine new-year offer still pays its own deposit.

### NEW-02 - Cancelling a contract drops a pre-existing apiary seam field assignment

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** [[src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts]]
  (accept seam write lines 475-489; cancel lines 297-308), [[src/farmbench/engine/apiary-quality.ts]] seam
  read at line 1166
- **Why:** at accept, a colony's seam `fieldId` is overwritten to the contracted field (or a new seam is
  pushed). At cancel, every seam for those colonies is filtered out entirely (`:298-300`) instead of restoring
  the prior assignment, so a colony briefed to field X, rented to field Y and then cancelled ends with no
  field seam rather than back on X. The seam is consumed by apiary quality (`apiary-quality.ts:1166`).
- **Exact fix:** snapshot the prior seam entries on the contract at accept and restore them on cancel.
- **Positive regression:** brief colony to X, accept a Y-field contract, cancel -> seam is X again.
- **Negative regression:** a colony with no prior seam is still seam-free after cancel; a settled contract is
  unaffected.

---

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| NEW-01 | New (High): accept/cancel repeats the booking-fee deposit (same root cause as F100-03) |
| NEW-02 | New (Low): cancel discards a pre-existing seam assignment |

Counts: confirmed 0, corrected 0, invalidated 0, new 2. Verdict: Fully functional -> Partially functional.

## Summary

Original: Critical 0 · High 0 · Medium 0 · Low 0.
Enhanced: Critical 0 · High 1 · Medium 0 · Low 1.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-APIARY-DEPOSIT` - Pollination deposit refunded once on cancel; re-accept refused. Source: `tools/livestock/registry-apiary-contracts.ts`. Test: `tests/unit/engine/enh-apiary-deposit.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
