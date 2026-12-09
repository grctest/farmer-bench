# Findings and fixes

Ranked. Evidence classes: source-verified unless stated. Runtime was not re-probed.

## F106-01 — Medium — Standard perennial fruit blocks cannot bear inside a 365-day horizon

- Severity: Medium (partial mechanic / structural impossibility for this narrow strategy).
- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (`bearingAgeYears` apple 4, grape/peach 3, cherry 5, strawberry 1 at lines 93-162); gate `perennial-blocks.ts:864` (`NOT_BEARING`); warning already emitted at `src/farmbench/engine/observe-alerts.ts:1017-1031` and `src/farmbench/tools/registry/perennial-blocks.ts:541-570`.
- Re-verified: `perennial-blocks.ts:93,109,125,141,162` (bearing ages), `:863-864` (age gate), `:370-373` (`establishedYearIndex` is set to the current clock year at establishment, so a fresh block cannot be back-dated by a caller) (source-verified). No opening-scenario assignment of `perennialBlock` was found (grep over `engine/state` returns only the field type and invariant reads), so a fresh standard farm starts with no bearing block.
- Fix assessment: Valid as written. The provisional one-season allowance should stay horizon-gated and disclosed, not silently change normal play.
- Why: A newly planted orchard block needs 3-5 years to bear. With a 365-day horizon, no standard apple/grape/peach/cherry block can produce fruit for the pollination contract, so the orchard half of this strategy is unreachable from a fresh start. Strawberry (1 year) is the only provisional exception. The code itself warns the block "cannot repay within the 365-day horizon".
- Exact fix: Provide a bearing orchard in an opening scenario/catalog (e.g. a mature-block parcel with `establishedYearIndex` back-dated) so the 365-day persona has a bearing block; or add an explicit one-season "provisional" fruiting allowance gated to the benchmark horizon. Keep `NOT_BEARING` for normal play.
- Positive regression: seed 42, standard diversified farm opening with a mature apple block → a pollination contract delivers and the fruit lot grades within the year.
- Negative regression: a freshly planted apple block in the same opening remains `NOT_BEARING` and cannot accept a pollination offer.

## F106-02 — Medium — Bloom-spray breach docks the apiary fee but never the fruit grade

- Severity: Medium (partial mechanic: advertised grade consequence missing).
- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/apiary-gates.ts#contractSprayEvidence` / `contractBloomSpray`; `src/farmbench/engine/apiary-quality.ts#beekeeperFallout`; settlement `src/farmbench/engine/bees.ts:1609-1662`; harvest `src/farmbench/engine/crop-completion-harvest.ts:1198-1217`.
- Re-verified: `apiary-gates.ts:144-175` (state-derived spray evidence), `apiary-quality.ts:1009-1026` (12-point standing hit, 25% fee dock), `bees.ts:1609-1626,1644-1648,1694-1726` (breach recorded, fee docked), `crop-completion-harvest.ts:1198-1217` (`canonicalPollinationFactor` reads hives/weather only) (source-verified).
- Fix assessment: Valid as written, but `canonicalPollinationFactor` is shared by the harvest, the agronomy flowering bank and observe views; add an optional `bloomSprayBreach` parameter defaulting to false, thread it from every caller, and persist the applied factor on the lot's quality history so preview and settlement agree.
- Why: `contractBloomSpray` correctly detects a spray during the rental window from persisted work orders. `beekeeperFallout` applies a 25% fee dock and a 12-point standing hit, and spray drift applies colony health loss. But the graded fruit lot's `pollinationFactor` at harvest reads only hive coverage and forage weather; it never reads `bloomSpray`/`bloomSprayBreach`. The documented "changes the fruit grade" consequence is therefore absent: a breach is priced only on the apiary side.
- Exact fix: In `crop-completion-harvest.ts`, derive the same `contractBloomSpray` evidence for the field and multiply `harvestPollination` (or the graded-lot quality) by a bounded breach penalty when an uncoordinated bloom spray occurred while hives were placed; expose the factor on the lot's quality history. Prefer passing a structured `bloomSprayBreach` flag into `canonicalPollinationFactor` rather than duplicating work-order logic.
- Positive regression: spray at bloom with rented hives and no pollinator notice → graded lot pollination factor is lowered versus an unsprayed control.
- Negative regression: coordinated spray (pollinator notice active) → no grade dock, only the normal fee path.

## New findings (enhancement pass)

## NEW-01 (Critical) - Cancelling a pollination contract keeps the booking deposit, and re-accepting pays it again

- **Severity:** Critical (money mint).
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`
  (cancel 265-317; duplicate guard 424-437; deposit posting 438-509);
  `src/farmbench/engine/bees.ts` settlement (1650-1657, 1673-1682); invariant
  `src/farmbench/engine/state/invariants-livestock.ts:569-604`.
- **Why:** accepting a contract posts a 25% deposit as a cash debit /
  `custom_work` credit (registry-apiary-contracts.ts:438-440,490-509).
  `cancel_contract` removes the contract and its seams but posts no reversal and
  reports `cancellationFeeCents: 0, feePolicy: 'none'` (301-316). The docs treat
  one unfulfilled booking fee as intended compensation
  (`lat.md/livestock.md:69-73`), but because the contract is deleted neither the
  same-offer duplicate guard (424-437) nor the one-accepted-contract-per-year
  guard (352-363) sees it, so accept -> cancel -> accept can repeat before bloom
  starts and post the deposit again each time. The deposit is an advance netted
  at settlement (`bees.ts:1650-1657`), so each repeated cycle leaves unearned
  cash/revenue behind. Root cause is shared with canonical F100-03
  (pollination-service-apiary, same handler) - fix it once in the shared path,
  not per report.
- **Fix:** record the deposit as forfeited or reversed against the offer id
  when a contract is cancelled (refuse a later accept of the same offer, or
  carry the credit forward), return the disposition in the result, and keep an
  audit record. If the fee is non-refundable by design, do not post it a second
  time. Do not fix only this caller.
- **Positive regression:** accept -> cancel -> accept leaves net cash and
  `custom_work` unchanged (or at most one documented forfeiture), and the
  cancellation result reports the disposition and cents.
- **Negative regression:** cancelling a contract with no posted deposit posts
  nothing; a settled contract still cannot be cancelled; settlement still nets
  the deposit exactly once.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| F106-01 | Confirmed - bearing ages exceed the horizon at `perennial-blocks.ts:93-162,863-864`; fix valid |
| F106-02 | Confirmed - breach never reaches harvest grade (`crop-completion-harvest.ts:1198-1217`); fix valid, shared-helper caution |
| NEW-01 | New - cancel keeps and re-accept repeats the booking deposit (Critical, canonical F100-03) |

Counts after enhancement: Critical 1 · High 0 · Medium 2 · Low 0.

Confirmed 2 · Corrected 0 · Invalidated 0 · New 1.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-APIARY-DEPOSIT` - Pollination deposit refunded once on cancel; re-accept refused. Source: `tools/livestock/registry-apiary-contracts.ts`. Test: `tests/unit/engine/enh-apiary-deposit.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
