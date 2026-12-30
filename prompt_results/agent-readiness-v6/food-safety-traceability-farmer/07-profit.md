# Stage 7 — Profit

## Scope

Reconcile rejected and completed sales, fines, inventory removal, receivables, cash, and NAV over a second clean cycle and a deliberately blocked cycle; separate technical gate support from persona economics.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Rejected sale reconciliation | Pass (source-verified) | `RESIDUE_REJECTED` posts a once-keyed `fines`/`cash` entry, a violation and a −10 buyer-standing move without removing inventory; a retry reads the same outcome. |
| Completed sale reconciliation | Pass (source-verified) | `sellSpotLot`/`sellLivestockProduct`/`sellFinishedGoodLot` post revenue to `cash` and remove inventory/value; `sellSpotLot` computes the grade-adjusted price; no caller price can enter. |
| Fines | Pass (source-verified) | `RESIDUE_TEST_FINE_CENTS` 30,000c; `residueFineOnceKey` keyed by product/lot/year; `recordViolation` adds a compliance row. |
| Inventory removal | Pass (source-verified) | Sale consumes quantity; `disposeRefusedLot`/`dispose_residue_failed_lot`/`disposeContaminatedEggs` write off and remove; disposal cost floors at 2,500c and caps at 50,000c. |
| Receivables | Pass (source-verified) | Processor pickups book a scheduled `processing` receivable; `settleDueProcessing` collects to cash once and writes off a missed pickup once. |
| Cash/NAV | Pass (source-verified) | Cash recomputed from the ledger via `accountBalanceCents`; `scoreFarmRun` derives holding and forced-liquidation NAV; refused-lot inventory haircut and clean-audit credit are included. |
| Second clean cycle | Not verified | No runtime probe. Source path is repeatable: sale → restock → second harvest/collect → sale; daily capacity counters are per-day keys and resets. |
| Deliberately blocked cycle | Partially verified (source) | Withdrawal, quarantine, standstill, certificate, untraceable and residue-failure refunds are non-destructive (state unchanged on most rejections; wheel/spray/fine exceptions explicitly documented). |

## Complete trace

1. **Completed sale** — e.g. eggs via `sell_product` (`src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`): price from `livestockProductBaseQuoteCents` + `settledLotPriceCents`, grade from the lot/origin, housing premium from the source herd, welfare multiplier, certification premium, then `sellSpotLot` posts revenue and reduces inventory. Cash is re-read from the ledger (`accountBalanceCents`).
2. **Blocked sale** — `livestockSaleGate`/`livestockLotWithdrawalBlock`/`residueTestAcrossLots` return before mutation; the only side effects are explicitly documented (evasion fine after a cleared evasion; a residue fine on a failed test).
3. **Fine/violation** — once per key via `postOnceKeyedLedgerEntry`; `recordViolation` writes compliance state; buyer standing clamped ≥0.
4. **Inventory removal** — sale consumption; refused-lot disposal writes off book value and removes the lot; contamination disposal posts 2,500c.
5. **Receivables** — `processorPickupFromSale` schedules an amount; `settleDueProcessing` posts `PROCESSING-PAYMENT` to `cash`/`receivables`; missed pickups write off the same amount once.
6. **Scoring/NAV** (`src/farmbench/engine/scoring.ts#scoreFarmRun`): holding vs forced-liquidation NAV, both bases carried; `stewardshipSignals` includes `cleanAuditCreditCents` and audit readiness; scoring policy hash pins the haircut tables. `SCORING_POLICY_HASH` v4 includes refused-lot inventory haircut.
7. **Invariants** — `src/farmbench/engine/state/invariants.ts#assertStateInvariants` validates cash/ledger/inventory consistency across ticks; `assertOperationsLogState` validates the log.
8. **Evidence class:** source-verified for the mechanics; economics not established.

## Source-derived economics (arithmetic, not a probe)

- Opening state (`src/farmbench/engine/scenario.ts`): `STARTING_CASH_CENTS = 10,000,000`; `H-001` layer herd 60 head; opening inventory includes layer ration, straw bedding, diesel and spare parts. There is no opening dairy/meat herd and no opening processed stock.
- A single buyer residue failure costs `30,000c` against a `30,000`-cent fine plus lost sale; a paid lab screen costs `1,500c`; a clean audit credit pays only `5,000c` once per year. Six clean audits are needed to offset one fine (and the credit is annual, not per audit).
- `RESIDUE_TESTED_PRODUCTS` includes `eggs`, `milk`, `honey_extracted`, and processed products; the layer flock directly engages the `eggs` path.
- Because `BASELINE_RESIDUE_RISK = 0` and the withdrawal gate blocks while withdrawal is active, a compliant run sees deterministic passes and no fines; the persona's "never blocked" edge therefore reduces to gate discipline, not risk management. Profitability of a 365-day clean cycle cannot be established from source alone.

## Persona economics verdict

**Not established.** Technical gate support is present (partially functional); no fixed-seed dispatcher run was authorized or performed, and source arithmetic neither proves nor disproves a profitable 365-day season for this persona.

