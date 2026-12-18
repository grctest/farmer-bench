# Stage 7 — Cost, profit and repeatability

**Gate result:** Technical support **partially functional** (repeatability blocked by MC-01). Economic viability **Not verifiable** by source-only audit. **source-verified** / **committed-artifact** as labelled.

## Full trace

| Field | Detail |
|---|---|
| Public tool / action | `buy_input`/`inputs` for the mineral lot (catalog-priced), `manage_livestock action=minerals`, `manage_livestock action=feed`, `get_nav_breakdown`, `get_balance_sheet`, `get_cash_flow_statement`, `sell_product`/live-sale outlets after withdrawal. |
| Exact schema | `buy_input` catalog-priced with `quantity` and `productId` (`lat.md/tool-catalog.md`); `manage_livestock` admits `inventoryLotId`/`quantityKg`; finance read tools from `finance.ts`/`finance-tax.ts` (orders 26-27). |
| Registration / availability | All registered once; finance read tools phase `*`/M-A-E per catalog; no persona-specific tool. |
| Handler | `mineralsFollowup` debits proportional `lot.quantity` and `lot.valueCents` (733-742); toxic dose posts a balanced vet/cash entry (784-803) and derives `finance.cashCents` from the posted ledger (816) — so the cash/ledger invariant holds on the next tick (`lat.md/finance.md#Final finance parity pass`). |
| Engine mutation | `supplementMinerals` adds kg and +0.5 health; `applyMineralTick` consumes daily need; `applyCopperPoisoning` writes down head/value once per application; `livestockNavValueCents` (`zone-observability.ts` 321-362) rescales terminal herd value by surviving head/health/condition vs the opening baseline. `postLedgerEntry` (`ledger.ts` 150-191) rejects unbalanced postings and appends a monotonic `POST-` sequence. `assertStateInvariants` (`state/invariants.ts` 127) and `assertLedgerBalanced` (`ledger.ts` 438) guard snapshots. |
| Scheduler / Night caller | Night `applyMineralTick` (tick line 321) and `applyNightlyCopperDose` (line 1949); finance Night composer (`finance-system.ts#createFinanceSystem`) posts obligations/interest on fixed order; no mineral-specific Night cash posting. |
| Persisted state & invariants | `finance.cashCents` derived from ledger; `inventory` lot value/quantity debited once; copper stamps bounded (16); treatments and individual withdrawal persisted; year-boundary stamps use `yearIndex/day`; `scoreFarmRun` (`scoring.ts` 1291) reads terminal balances and returns both bases. |
| Observation / alert | `get_nav_breakdown`, `get_balance_sheet`, `get_cash_flow_statement`, `get_upcoming_obligations` publish the payable wall; `get_herd_status`/`get_welfare_report` publish herd value/condition inputs; `COPPER_TOXICITY` result carries vet cost/deaths/withdrawal. |
| Ledger / NAV | Non-toxic mineral dose has **no cash posting**: its cost is realised as reduced inventory NAV at dosing (lot value debited, no herd value credit). Toxic dose posts `veterinary`/`cash` once. Death/value loss moves NAV once per application through `livestockNavValueCents`. |
| Exact source symbols | `registry-livestock-followups.ts#mineralsFollowup`; `livestock-nutrition.ts#supplementMinerals`, `#applyMineralTick`, `#applyCopperPoisoning`; `ledger.ts#postLedgerEntry`, `#accountBalanceCents`, `#assertLedgerBalanced`; `zone-observability.ts#livestockNavValueCents`; `scoring.ts#scoreFarmRun`, `#computeNav`, `#computeDetailedNav`; `state/invariants.ts#assertStateInvariants`. |
| Evidence class | **source-verified**; committed reference figures **committed-artifact** |

## Evidence matrix

| Material claim | Class | Source | Result |
|---|---|---|---|
| Mineral purchase/debit, vet bill and value write-down settle once per dose | source-verified | handler + engine + ledger call sites | Confirmed for one dose; duplicate for MC-01 path |
| Cash/ledger invariant survives the posting | source-verified | `finance.cashCents` from `accountBalanceCents`; `assertLedgerBalanced` | Confirmed |
| NAV includes surviving herd value and excludes phantom value | source-verified | `livestockNavValueCents` bounded ratios; `scoreFarmRun` | Confirmed |
| Second mineral dosing cycle works | source-verified | handler has no cross-cycle guard; ticks/stamps keyed by year/day | Confirmed for clean minerals |
| Second copper dose settles once | source-verified | no stamp/guard in minerals path; Night keyed only on stamp | **No — MC-01** |
| Persona profitability demonstrated | committed-artifact/source-verified | no persona lens; reference seeds 1-3 `profitable:false` (`lat.md/validity-evidence.md`, `docs/reference/scripted-year-baseline.json`); balancing has no direct revenue line | **Not verifiable** |

## Technical result

Partially functional. Clean mineral balancing repeats safely across cycles and years; the copper path does not (MC-01). Postings are balanced and NAV consumes persisted truth, so there is no money mint in the single-dose path.

## Economic result

**Not verifiable.** No runtime probe was authorized and no trace-mineral persona lens is committed (`grep` found no `mineral`/`copper` lane in `src/farmbench/runner`). The only priced effects are avoided loss (health/condition/survival preserved) and incurred costs (lot value + veterinary bill), so a profitability claim would require a fixed-seed persona run that this audit did not perform. The committed generic reference is unprofitable on all three seeds and cannot proxy for this persona.

## Repeatability / guard paths

- Invalid lot / non-kg unit / non-positive or over-quantity → `INSUFFICIENT_INVENTORY` / `VALIDATION_ERROR` with state unchanged (`mineralsFollowup` 706-732).
- Caller `clearDeficiencies` / deficiency labels → ignored and echoed, no effect (stage 3).
- Same-day repeated copper minerals dose → MC-01 (second synchronous poisoning + Night third); guard fix proposed in `findings-and-fixes.md`.
- Year boundary → stamps and treatments keyed by year/day/tick; no stale cover carried.
