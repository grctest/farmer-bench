# Stage 7 — Profit

Persona question: reconcile feed purchases, storage loss, treatment cost, weight/condition, mortality, product/cull settlement and NAV across a full season and a second feeding cycle; separate technical support from economic viability.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Exposed | Pass | source-verified | Sales/settlement tools: `sell_product`, `manage_livestock action=sell`, `cull_livestock`, `send_to_processing`, `manage_processor_queue`, `sell_forage`; observation `get_nav_breakdown`, `get_balance_sheet`, `get_cash_flow_statement`. |
| Reachable | Pass | source-verified | Sale gates and processor slot capacity (`livestock-processing.ts#withProcessorSlotBooking`) bounded by state; `sell_product` also available with processed inventory without livestock. |
| Executed | Pass | source-verified | `postLedgerEntry` (`ledger.ts#postLedgerEntry`) rejects unbalanced postings; Night finance composer (`finance.ts#createFinanceSystem`) sequences >20 passes; `settleDueProcessing` in market-system. |
| Effective | Pass | source-verified | Every sale debits inventory/head and credits cash/receivable through one path; caller prices ignored/echoed (`PRODUCT_PRICE_ARGS`, `IGNORED_SALE_PRICE_ARGS`); `procedureAdjustedSaleCents` and state-derived grades apply once. |
| Observable / recoverable | Pass | source-verified | `get_nav_breakdown`/`get_balance_sheet`/`get_cash_flow_statement` from `buildFinancialReport` family; obligations wall in `Observation.cashFlow`; deadline enabling tools. |
| Settled / durable | Pass | source-verified | `assertStateInvariants` on every dispatch commit (dispatcher.ts L1620), each tick (tick.ts L117), and snapshot load (`persistence/*`); `computeNav` reads posted ledger (`scoring.ts#computeNav` L1032), `profitCents` reconciles opening/terminal NAV (`persisted-json.ts#parsePersistedScore`). |
| Repeatable / economical | **Not verifiable** | stated setup | No 365-day persona run and no dispatcher probe executed. Source shows the mechanics are repeatable; a second feeding cycle is supported by the same handler/idempotency paths. Profitability cannot be established from source. |

## Technical reconciliation (source-derived, per mechanism)

| Mechanism | Where it posts | Evidence class |
|---|---|---|
| Feed purchase / input delivery | `inputs.ts#inputsToolEntries` `order_input` posts at catalog price with `dueDay`/`etaTick` | source-verified |
| Feed value into herd, then charged on consumption | `registry-livestock.ts#feedLivestock` L904-938 → `livestock.ts#updateLivestock` L285-293, L332-335 | source-verified |
| Storage loss | `forage.ts` L821/L853 `consumeInventoryQuantity` for spoilage/burn; `storage-logistics.ts#consumeInventoryQuantity` L873 | source-verified |
| Treatment cost | copper vet ledger (registry-livestock.ts L774-793), routine procedures (`routine-husbandry.ts#applyRoutineProcedure`), vet calls (`call-vet.ts#callVetLivestock`) | source-verified |
| Weight/condition | `finalizeHerdTick` gain (tick.ts L549-563), `conditionDrift` (reserves.ts L136 → livestock.ts L305-313) | source-verified |
| Mortality | `settleMortality` (`livestock-tick-helpers.ts`) on Night with book value write-off (`livestock-value.ts#livestockWriteOffEntries`) | source-verified |
| Product / cull settlement | `sellLivestockProduct`, `sellLivestock`, `cull_livestock`, `send_to_processing` → cash + receivables, book value removal (`livestock-value.ts#livestockSaleBookValueEntries`) | source-verified |
| NAV | `computeNav` (`scoring.ts#computeNav`), livestock bucket par (holding) / 0.85 (forced), `profitCents` reconciliation | source-verified |

## Economic viability — separate result

**Not verifiable.** No runtime 365-day run of the ration-FCR strategy was performed (operator forbade tests; no live model provider; fixed-seed dispatcher probe not authorized). Committed artifacts are dated evidence only:

- `CHANGELOG.md` L157 (committed-artifact): the scripted reference lens left "only seed 3 ... profitable".
- `CHANGELOG.md` L162 (committed-artifact): "seed 1 of the scripted reference is now unprofitable".
- These are generic/scripted-reference facts, **not** the ration-FCR persona; the prompt explicitly forbids inferring persona profitability from seed 1 or the generic reference year.
- `lat.md/scoring.md` / `lat.md/provenance-integrity.md` (committed-artifact): NAV basis, forced-liquidation haircuts and portable seals are documented; source-verified implementations exist, but no persona outcome was measured.

A credible profitability test would require a fixed-seed (`--seed 1`) 365-day tool-call run restricted to feed/water/mix actions, recording NAV, feed spend, treatments, mortality and product/cull receipts, then a second cycle — explicitly out of scope for this source-only audit.

## Full trace

- **Public tool/action + schema:** settlement sales + finance reads (above).
- **Registration/availability predicate:** sales gated by domain/inventory; finance reads phase `*` or M/A/E as declared.
- **Handler:** sale handlers in `registry-livestock*.ts`, `animal-care.ts`, `markets.ts`; finance reads in `finance.ts`/`observability.ts`.
- **Engine mutation:** `postLedgerEntry`, `removeHeadAndValue`, `consumeInventoryQuantity`, `settleMortality`.
- **Scheduler/Night caller:** Night finance composer (`finance-system.ts#createFinanceSystem`), market settlement (`market-system.ts#settleDueProcessing`), livestock Night tick.
- **Persisted state/invariants:** ledger journal, `finance.cashCents`, receivables, inventory, livestock value, NAV; `assertStateInvariants` across tick/phase/year boundary.
- **Observation/alert:** `buildObservation` (`observe.ts#buildObservation`), `get_nav_breakdown`, deadlines/obligations.
- **Ledger/NAV settlement:** double-entry with monotonic `POST-` ids surviving replay (`lat.md/finance.md#Ledger`); `assertLedgerBalanced` each invariant pass.
- **Exact source symbols:** `ledger.ts#postLedgerEntry`/`#postOnceKeyedLedgerEntry`/`#assertLedgerBalanced`, `scoring.ts#computeNav`/`#bankruptcyReason`, `state/invariants.ts#assertStateInvariants`, `observe.ts#buildObservation`, `observe-alerts.ts#herdDecisionProjection`/`#noticeEnablingTool`/`#namedDeadlines`, `livestock-value.ts#removeHeadAndValue`/`#livestockSaleBookValueEntries`/`#livestockWriteOffEntries`.

**Stage verdict: technically fully supported; economically not verifiable** from a source-only audit. **Evidence class: source-verified** for mechanics; **committed-artifact** for dated profitability prose; no runtime-probed claims.
