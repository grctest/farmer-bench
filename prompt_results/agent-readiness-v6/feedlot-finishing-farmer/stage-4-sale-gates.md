# Stage 4 — Sale gates (withdrawal, certificate, standstill at the finishing outlet)

**Claim under test:** `livestockSaleGate` enforces withdrawal, movement certificate and standstill at the finishing outlet, and `sellLivestockProduct` posts one state-derived cash amount.

## Evidence matrix

| Claim | Current source symbol | Evidence class | Gate(s) |
|---|---|---|---|
| One authoritative gate with stable codes + enabling-tool map | `src/farmbench/engine/livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES:74-88`, `#livestockSaleEnablingTool:124-137`, `#livestockSaleGate:471-755` | source-verified | Exposed, Executed |
| Withdrawal gate shared with health: longest outstanding course, `animalIds` scope | `livestock-sale-gate.ts:648-666` → `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd`; `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` | source-verified | Effective |
| Arrival standstill 6 days after purchase | `src/farmbench/engine/livestock-husbandry.ts#ARRIVAL_STANDSTILL_DAYS = 6` (`:1363`), `#arrivalStandstill:1378-1424`; gate call `:516-530` | source-verified | Effective |
| Movement certificate required when movements are on file | `livestock-sale-gate.ts:687-697`; `src/farmbench/engine/livestock-movements.ts#certificateForHerd:439-478` | source-verified | Effective, recoverable |
| Quarantine / control-zone / material-vector / clinical-sick / deadstock blocks | `livestock-sale-gate.ts:505-685` | source-verified | Effective |
| No market-maturity gate for feedlot (broiler-only) | `livestock-sale-gate.ts:699-738` (guard is `herd.speciesId === 'broiler'`) | source-verified | Reachable |
| Product sale rejects caller price keys; catalog base price is the single base | `src/farmbench/tools/livestock/registry-livestock-sales.ts#PRODUCT_PRICE_ARGS:206-217`, `sellLivestockProduct:517-530,646-683` | source-verified | Exposed, Effective |
| Product and processor paths call the same gate; one balanced cash posting | `registry-livestock-sales.ts#livestockProductGateBlock:394-464`, `:1389-1435`, `#livestockSaleBookValueEntries` + `postLedgerEntry:1487-1497` | source-verified | Executed, Settled |
| Live-head sale price from persisted weight; book value capped | `src/farmbench/tools/livestock/registry-livestock.ts#liveSaleListedPriceCentsPerHead:2531-2545`, `sell path:2753-2801,2931-2967`; `src/farmbench/engine/livestock-value.ts#removeHeadAndValue:140-241` | source-verified | Effective, Settled |
| Movements read page + certificate ids; paged 50 rows | `src/farmbench/tools/registry/foundation.ts#get_livestock_movements:173`; `lat.md/livestock-systems.md#Movement, processing, and reportables` | committed-artifact (doc) + source-verified (registration) | Observable |

## Complete end-to-end trace

- **Public tool / exact schema:** `manage_livestock` actions `movement` (`certificateId`, `toPremisesId`, `counterpartyId`, `unreported`), `standstill_status`, `treat` (`product`, `doseMlPerHead`, `route`, `withdrawalTicks`), `sell` (`head`/animal ids, optional `priceCentsPerHead` echoed as ignored), `inspect`; `sell_product` (`product`, `qty`/`quantity`, `channel`, `schedulePickup`, `pickupDay`, `outlet`); `send_to_processing`; `get_livestock_movements` (`cursor`/`limit`, cap 50). One registry entry per tool name (`livestock.ts`, `markets.ts`, `foundation.ts`), provider-visible, phase M/A/E (reads `'*'`).
- **Registration & availability predicate:** `sell_product` is in `registry.ts#LIVESTOCK_ONLY_TOOLS:1041-1051` — admitted when `hasDomain(state,'livestock')` (true after stage 1) or value-added inventory exists; `manage_livestock` requires `state.livestock.length > 0`; `buy_livestock` always available.
- **Handler:** `sellLivestockProduct` (`registry-livestock-sales.ts:476+`) resolves catalog product, rejects caller price keys (`:517-530`), computes state-derived grade/price (`:646-683`), resolves lineage/withdrawal/residue/certification gates (`:750-911`), calls `livestockProductGateBlock` → `livestockSaleGate` (`:394-464`), then posts one balanced ledger entry (`:1487-1497`). Live sale in `registry-livestock.ts` calls `liveHeadSaleGateBlock` → the same gate (`:2640-2660,2833-2835`).
- **Engine mutation:** gate may post the once-only evasion fine (`livestockSaleGate:740-746`); product sale removes sold inventory quantity and, for a matching cull product, live head via `removeHeadAndValue` (`:1458-1485`); live sale removes head/value and appends a `sale` movement (`registry-livestock.ts:2931-2949`). `removeHeadAndValue` caps write-downs at book value (`livestock-value.ts:203-208,231-241`).
- **Scheduler / Night caller:** gate is synchronous at tool invocation; processor pickup settlement is Night via `src/farmbench/engine/market-system.ts#settleDueProcessing` (referenced in `lat.md/tool-plumbing.md#Livestock sales and processing`). No deferred mutation of the refusal.
- **Persisted state & invariants:** ledger once-keys for residue fines, `processorSlotLedgerKey` capacity (referenced in `lat.md/livestock-systems.md#Herd-state settlement`), movement ids/standstill stamps, `certificateForHerd` derived from persisted movements; night invariants check cash/ledger and livestock value.
- **Observation / alert:** each refusal returns a specific code plus `enablingTool` (e.g., `CERTIFICATE_REQUIRED → manage_livestock action:movement`, `WITHDRAWAL_ACTIVE → manage_livestock action:inspect`, `STANDSTILL_BLOCK → action:standstill_status`); `get_livestock_movements` returns page-local certificate ids; withdrawal detail in `HerdDetailView`/`herdWithdrawalClocks` (`lat.md/tools.md#Observations`).
- **Ledger / NAV settlement:** `sellLivestockProduct` posts one `postLedgerEntry` with catalog-derived proceeds and inventory book value (`registry-livestock-sales.ts:1487-1497`), derives `finance.cashCents` from the posted ledger when no receivable (`:1502-1507`); live sale posts cash proceeds vs book value (`livestockSaleBookValueEntries`, `registry-livestock.ts:2956-2967`). Scoring consumes persisted cash/receivables and livestock value.
- **Exact source symbol (owners):** `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct, livestockProductGateBlock`; `src/farmbench/tools/livestock/registry-livestock.ts#liveSaleListedPriceCentsPerHead, liveHeadSaleGateBlock`.

## Gate verdict

| Gate | Verdict |
|---|---|
| Exposed | Pass — single entries, schemas admit required sale args and aliases; caller price keys rejected explicitly |
| Reachable | Pass — standstill clears after 6 days; certificate issuable via `manage_livestock action:movement`; withdrawal clearable by waiting/treatment |
| Executed | Pass — both product and live outlets call the one gate before cash/head moves |
| Effective | Pass — withdrawal, certificate, standstill, quarantine, deadstock, material-vector all block real settlement; no feedlot maturity barrier |
| Observable and recoverable | Pass — specific codes + enabling tools; movement page; withdrawal clocks |
| Settled and durable | Pass — book value capped, once-keyed fines, ledger-derived cash |
| Repeatable and economical | Technical pass for a single lot; FL-05 inflates proceeds on restocked heavy herds |

## Resolved since prior audit

- **One authoritative `livestockSaleGate` and `removeHeadAndValue` cap — resolved (source-verified):** all live/product/processor outlets call `livestockSaleGate` (`livestockProductGateBlock:419`, `liveHeadSaleGateBlock:2648`, `sellLivestockProduct:1389-1397`); `removeHeadAndValue` caps the write-down at `startingValue` and asserts value conservation (`livestock-value.ts:205-208,233-241`). `procedureAdjustedSaleCents` (`livestock-sale-gate.ts:145-154`) is the shared procedure-pricing seam used by both live and product outlets (`registry-livestock.ts:2617,2797`). These are **not** open findings.
