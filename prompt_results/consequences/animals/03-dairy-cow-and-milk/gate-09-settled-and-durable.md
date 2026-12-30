# Gate 9 — Settled and durable

**Verdict: Pass (with H2 double-application caveat).**
Evidence class: `source-verified`. No runtime probe.

## Required proof

Lot removal, dumped share, cash, receivables, vet liability, replacement cost and NAV post once and survive replay/rollover.

## Complete trace tuple

| Trace element | Value | Evidence class |
|---|---|---|
| Public tool / action and schema | `sell_product`; `manage_livestock action=collect`; `manage_dairy` actions; `buy_livestock`; `cull_livestock` | source-verified |
| Registration / availability predicate | livestock domain; phase `M/A/E` | source-verified |
| Handler | `sellLivestockProduct`; `manageLivestock`; `manage_dairy`; `buyLivestock` | source-verified |
| Engine mutation | Sale removes `sold` quantity from inventory lots and posts `livestockSaleBookValueEntries`; collect posts `inventory`/`livestock_sales`; Night dump posts `losses`/`livestock_sales`; replacements post purchase; culls post `removeHeadAndValue` | source-verified |
| Scheduler / Night caller | Night dump ledger posting inside `advanceHerdForTick`; idempotency via once-keys for periodic charges, not for Night dump (natural per-tick settlement) | source-verified |
| Persisted state | `ledger.postings[]` with `onceKey`; `finance.cashCents` derived from the ledger; `inventory` lots; `extendedSystems.marketSalePaths`; `receivables` via pickup | source-verified |
| Observation / alert | Sale result returns `revenueCents`, `bookValueCents`, `productQualityMultiplier`, `ignoredCallerArgs`, `ignoredArgs`; Night notice | source-verified |
| Recovery action | `resume`/replay covers the same state; duplicate hooks are resisted by once-keys on treatment/CIP/fines | source-verified |
| Buyer / disposal gate | `sharedOutletLotBlock`; `lotGradeHoldQuarantineBlock` | source-verified |
| Ledger / NAV settlement | Integer-cent arithmetic; `milkSettlementValueCents`; `dumpedMilkLossCents`; `computeNav`/`forcedLiquidationNav`/`scoreFarmRun` | source-verified |
| Exact source symbol | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`; `src/farmbench/engine/livestock-value.ts#livestockSaleBookValueEntries`; `src/farmbench/engine/dairy-operations.ts#milkSettlementValueCents`, `#dumpedMilkLossCents`, `#cleanDairyProductSpill`; `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified |

## Gate verdict detail

- **Once-only:**
  - mastitis treatment, CIP and residues fines use `onceKey` / per-phase markers; a repeated call in the same phase returns `PRECONDITION_FAILED` and posts no second entry.
  - Night dump loss is posted once per `finalizeHerdTick` run on the held units before they are zeroed.
  - `dairyTankTick` is deterministic from persisted `tankTempC`, so replay yields the same loss.
- **Inventory/lot removal:** the sale removes sold quantity from the lots and computes `bookValueRemoved` proportionally; `remaining` guards against over-consumption.
- **Double haircut:** the warm-tank dump share is applied both at accrual and sale (H2), so the cash set is underpaid relative to one consistent haircut — analysed in gate 3.
- **NAV durability:** the ledger is the single source (`accountBalanceCents`), and `computeNav`/`forcedLiquidationNav` read it; a cull/replacement posts value conservation through `removeHeadAndValue`.
- **Replay/rollover:** `yearIndex` is only a clock coordinate; day/tick stamps (treatment and hold) survive because they are absolute tick numbers.

## Regressions for this gate

- **P-SET1 (positive):** one successful `sell_product` posts exactly one balanced ledger entry and decrements the lot quantity exactly once; a replay with the same `callId` returns the cached result without a second posting.
- **N-SET1 (negative):** a second `manage_dairy action=treat_mastitis` in the same phase returns `PRECONDITION_FAILED` and leaves one `veterinary`/`cash` pair only.
