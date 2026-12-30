# Gate 9 — Settled and durable

**Verdict: Functional.**

## Trace tuple

| Element | Evidence (source-verified) |
|---|---|
| Public tool / schema | `manage_livestock` (feed/minerals/treat/vet), `perform_species_chore`, `shear_wool`, `cull_livestock`, `send_to_processing`, `sell_product`, `husbandry_task action=dispose`, `manage_predation`. |
| Registration / availability | Live. |
| Handler | The handlers above; each settles through `ledger.ts`. |
| Engine mutation | Inventory/head removal via `removeHeadAndValue`/`livestockSaleBookValueEntries`; costs via `postLedgerEntry`/`postOnceKeyedLedgerEntry`. |
| Scheduler / Night caller | Night settles mortality (`settleMortality`) and incident consumption; settlement ran on the tool call. |
| Persisted state | `ledger`, `finance.cashCents`, `inventory`, `livestock` head/value, `mortalityDebt`, `movements`. |
| Observation / alert | `get_finance`, `get_herd_status`, `get_observation` read back the posted ledger. |
| Recovery action | N/A (settlement). |
| Buyer / disposal gate | `livestockSaleGate`; `processorDeliveryAcceptance`; `cullSettlementCents`. |
| Ledger / NAV | `postLedgerEntry` (balanced double-entry); `computeNav`; `forcedLiquidationNav`; `scoreFarmRun`. |
| Exact symbols | `ledger.ts#postLedgerEntry`, `#postOnceKeyedLedgerEntry`; `scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`; `livestock-value.ts#removeHeadAndValue`, `#livestockSaleBookValueEntries`. |
| Evidence class | **source-verified**. |

## Settlement invariants (source-derived)

- **One-posting rule**: every cost and sale settles through `postLedgerEntry`
  (balanced debit/credit); receipt-producing legs use `postOnceKeyedLedgerEntry`
  keyed by a stable key.
- **Head/value conservation**: sales offset sale proceeds by removed book value
  (`livestockSaleBookValueEntries`); deaths/disposal write off via
  `livestockWriteOffEntries`; removed head and book value move together.
- **NV durability**: `computeNav` reads the persisted ledger, inventory, live
  herd value and `mortalityDebt`; nothing in the promise recomputes NAV from
  transient locals.
- **Duplicate completion hooks**: `livestockSaleGate` returns before mutation;
  `postOnceKeyedLedgerEntry` keys prevent a second settlement of the same sale,
  residue fine, disposal or processor miss (`PROCESSING-MISSED-PICKUP:<id>`).
- **Replay**: `mortalityDebt` is clamped and carried; a replay of a Night pass
  cannot re-debit an already-settled movement.
- **Year rollover**: ledger and inventory are not year-scoped cleared; N/A
  resets.

## Gate verdict

**Functional** — sheep feed/mineral/vet/chore/shear/cull sales, disposal,
liabilities and NAV post once through the shared ledger and survive snapshots,
replay and year rollover.
