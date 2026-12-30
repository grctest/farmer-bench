# Gate 9 — Settled and durable

**Verdict: Pass.**

Head removal, carcass lot provenance, commission/yardage, receivables, liabilities and NAV
each post once and survive replay.

| Settlement element | Posting | Once-key | Evidence |
|---|---|---|---|
| Cull / live sale | `removeHeadAndValue` + `livestockSaleBookValueEntries` (proceeds vs book value) | ledger entry per sale; genetics record per head | `source-verified` |
| Processor delivery | `removeHeadAndValue` + `livestockSaleBookValueEntries` → `receivables`; payout adjusted for welfare, transport, standing, certification, late-sale | `PROC-<year>-<day>-<seq>` scheduled row; missed pickup written off under `PROCESSING-MISSED-PICKUP:${item.id}` | `source-verified` |
| Processing to inventory | `removeHead` + `inventory` debit / `livestock` credit / `livestock_sales` gain or loss | lot id `PROC-<herd>-<year>-<day>-<postings+1>` with `processedLotProvenance` | `source-verified` |
| `sell_product` of `graded-carcass` | `settledLotPriceCents` → cash (or receivable) | product/lot settlement guard | `source-verified` |
| Manure removal | `contractor_expense` debit / cash credit | one ledger entry per action | `source-verified` |
| Pen remediation | `repairs` debit / cash credit | `pen-remediation:<herd>:<year>:<day>:<phase>` | `source-verified` |
| Incident cleanup | `repairs` debit / cash credit | `herd-incident-clean:<herd>:<kind>:<year>:<day>:<phase>` | `source-verified` |
| Treatment | charge on `manage_livestock action=treat`; withdrawal persisted | treatment record id with `startedTick` | `source-verified` |
| Vet visit | `veterinary` debit / cash credit | one ledger entry per visit | `source-verified` |
| Death / mortality | `settleMortality` integer head loss + mortality write-off | per-tick settlement key | `source-verified` |
| NAV | `computeNav` reads `livestockNavValueCents`; `forcedLiquidationNav` applies `FORCED_LIQUIDATION_HAIRCUTS.livestock = 0.85` | one fold per basis in `scoreFarmRun` | `source-verified` |

## Durability and replay

- `removeHeadAndValue` caps removed head at `herd.head`, records `removedAnimalIds` once,
  and drops a zero-head herd (except poultry cycle).
- `processedLotProvenance` carries the source herd id and head count on the minted
  `graded-carcass` lot; a sale uses that provenance for the residue/withdrawal probe.
- `scoreFarmRun` computes holding and forced bases from the same terminal state; repeated
  scoring is a pure fold.
- Replay: every ledger post runs through `postLedgerEntry`; once-keyed claims for
  remediation, incident cleanup, missed pickup and evasion fines prevent double charge.
- No duplicate queue/processing hook was found that removes head twice for one receipt:
  `send_to_processing`, `process_livestock` and the auction path each call
  `removeHeadAndValue` once per successful receipt.

## Cautions

- `graded-carcass` lot grade at `sell_product` uses the persisted lot grade stamped at
  processing time; it does not re-derive from `processingQuality` the way `meat-chicken`
  does. The persisted grade is state truth, so this is not a laundering hole, but the
  processing snapshot is the settlement authority.
- `withProcessorSlotBooking` is additive and non-refusing; the capacity refusal lives in
  `processorDeliveryAcceptance` (gate 8 / F-07).
