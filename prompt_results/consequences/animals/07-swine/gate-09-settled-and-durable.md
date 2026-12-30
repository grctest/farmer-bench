# Gate 9 — Settled and durable

**Verdict: Pass (source-verified).** Feed/vet/manure, disposal, cull sale, liabilities and NAV post
once and survive snapshots, replay and year rollover.

## Trace tuple

| Element | Swine truth |
|---|---|
| Public tool/action | `manage_livestock action:feed/water/remove_manure/clean_incident`, `apply_manure`, `cull_livestock`, `process_livestock`, `send_to_processing`, `sell_product`, `husbandry_task` |
| Handler | `feedLivestock`, `removeManureLivestock`, `cleanIncidentLivestock`, `applyManure`, `cull_livestock`, `process_livestock`, `send_to_processing`, `sellLivestockProduct` |
| Engine mutation | `postLedgerEntry` (cash/ledger/finance), `livestockSaleBookValueEntries`, `livestockWriteOffEntries`, `removeHeadAndValue` |
| Scheduler / Night caller | `advanceHerdForTick` → `settleMortality` write-off + `MANURE-HANDLING:${herd.id}:${year}-${day}` once-key; `sweepMmpDeadlines`; `recordViolation` |
| Persisted state | ledger entries, `finance.cashCents`, `HerdState` removal, `inventory` lots, `scheduled` pickups, `treatments`, compliance records |
| Observation / alert | `get_herd_status`, notices; `settlement` data returned in handler payload |
| Recovery action | `feed`/`water`/`treat`/`clean_incident` |
| Buyer / disposal | `livestockSaleGate` before any removal/ledger |
| Ledger / NAV | `postLedgerEntry`; `computeNav`/`forcedLiquidationNav`/`scoreFarmRun`; carrying value removed from `livestock` account and proceeds credited |
| Source symbol & evidence | `ledger.ts#postLedgerEntry`, `livestock-value.ts#livestockSaleBookValueEntries`, `#livestockWriteOffEntries`, `#removeHeadAndValue`, `scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`; **source-verified** |

## Once-only / replay guards (verified)

- **Mortality settlement:** `settleMortality` settles integer head loss and carries clamped
  `tickMortalityDebt`; the write-off posts through `livestockWriteOffEntries` (not re-applied).
- **Manure handling:** Night post is once-keyed `MANURE-HANDLING:${herd.id}:${year}-${day}` and
  credits/debits `labor`/`cash`; a replicated Night cannot double-charge.
- **Feed:** `feedLivestock` debits the source lots exactly (`debits` map) and credits
  `feedReserveKg`/`feedReserveValueCents`; `recordCareTask` stamps once/phase.
- **Sale / cull / process:** `livestockSaleGate` is checked before `removeHead`; `postLedgerEntry`
  posts sale proceeds and book-value offset once; `process_livestock` mints one lot and removes
  head once; `send_to_processing` books a receivable.
- **Cleanup:** `herd-incident-clean:${herdId}:${kind}:${year}:${day}:${phase}` once-key plus
  `careTaskClaimedThisTick`.
- **Violations:** `recordViolation` is deduped by kind/field/herd key and posted once by the
  inspection sweep.
- **Durability:** all ledger fields are serializable state; `computeNav`/`forcedLiquidationNav`
  compute from persisted state; nothing in the sale/settle path clears history.
