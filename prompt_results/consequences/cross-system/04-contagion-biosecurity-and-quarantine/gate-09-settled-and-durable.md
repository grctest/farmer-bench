# Gate 09 - Settled and durable

**Verdict: Partial** (source-verified)

Fines and disposals mostly post once through ledger once-keys and survive replay, and NAV reads the same ledger. But the disease quarantine never settles to an end (F-04-04), the honey-residue clearance binds no test to the cleared colony (F-04-08), and a residue fine is silently skipped when cash is short (no payable leg).

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `send_to_processing`, `sell_product`, `manage_livestock action=sell/depopulate`, `clear_honey_residue`, `dispose_contaminated_eggs`, `contain_spill` |
| Registration and availability predicate | Livestock/apiary/waste domain prerequisites; some tools phase-gated |
| Handler | `registry-livestock-sales.ts#sellLivestockProduct`; `markets.ts` `send_to_processing`; `registry-livestock.ts#sellLivestock`; `registry-livestock-followups.ts#depopulateFollowup`; `food-safety-residue-lab.ts#clearHoneyResidue` |
| Engine mutation | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#postOnceKeyedLedgerEntry`, `#hasLedgerOnceKey`, `#accountBalanceCents`, `#payOrAccrue`; `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`; `src/farmbench/engine/livestock-processing.ts#withProcessorSlotBooking` |
| Scheduler/Night caller | `src/farmbench/engine/market-system.ts#settleDueProcessing` (pays processor receivables); `src/farmbench/engine/finance/lifecycle-night.ts#disposalCompoundingNight`; `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` |
| Persisted state | `LedgerState.postings` (once keys), `extendedSystems.livestockEvasionFines`, `extendedSystems.processorSlotLedger`, `extendedSystems.disposalCompoundedMovementIds`, `finance.cashCents` |
| Observation/alert | Sale result `evasionFineCents`, `withdrawalTicksRemaining`; disposal notices; processor queue readout |
| Recovery action | Pay off fine (cash/AP), dispose, next processor slot |
| Buyer/disposal gate | The sale gate runs before any head removal; refuses a lot at every outlet |
| Ledger/NAV settlement | Evasion fine: `fines` debit, cash credit (clamped), `accounts_payable` credit for the remainder, key `settlement:livestock-evasion-fine:<movementId>`; residue fine: key `settlement:residue-fine:<productId>:<lotId>:<year>` posted only when cash covers it; disposal: `payOrAccrue` posts the full amount; NAV reads cash and AP through `src/farmbench/engine/scoring.ts#computeNav` |
| Exact source symbol | `src/farmbench/engine/livestock-sale-gate.ts#postEvasionFine`, `#livestockEvasionFineOnceKey`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#residueFineOnceKey` |
| Evidence class | source-verified |

## Proof

- **Evasion fine is single-post**: the once-key is bound to the movement id, `hasLedgerOnceKey` is checked before posting, and a dropped observation map is healed from the journal instead of re-posting. Replay of the same movement cannot post twice.
- **Disposal compounding is single-post per night**: keys are `DISP-<herdId>-<movementId>@<clockOrdinal>` and the persisted set is capped at `MAX_DISPOSAL_SETTLEMENT_KEYS` 512; `payOrAccrue` books the full amount so a cashless farm cannot truncate the liability.
- **Processor receivables settle from the scheduled item**: `settleProcessingItems` posts cash against receivables once and removes the item; a replay cannot find it again.
- **Residue fine gap**: `fined` is `null` when `state.finance.cashCents < fineCents`, so no fine and no payable is recorded and `alreadyPosted` stays false; a later retry with cash can post it. A cashless farm escapes the 30,000c fine at the moment of refusal.
- **Year rollover**: once keys are strings on the journal, not year-scoped arrays; `processorSlotLedgerKey` is year-day scoped (correctly resets capacity per day, but see F-04-10); disposal keys carry absolute ordinals.
- **Quarantine does not settle to an end**: no posting or state end exists for the disease episode (F-04-04) or the material episode (F-04-05), so the herd's NAV stays stranded rather than being settled.

## Gate-specific regressions

- Positive: one evasion -> one 25,000c fine (cash + AP = 25,000); replay posts nothing; `finance.cashCents === accountBalanceCents(ledger,'cash')`.
- Negative: a second sale with the same marker posts no second fine; a residue failure with zero cash must still book a payable (currently it books nothing - a finding).
