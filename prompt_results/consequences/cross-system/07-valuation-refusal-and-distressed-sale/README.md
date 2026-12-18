# Consequence audit 07 - valuation, refusal and distressed sale

## Scope

Buyer-side valuation and refusal across every outlet: a degraded or encumbered asset or lot meets a buyer gate, is refused, downgraded or discounted, and settles at distressed value rather than escaping through a weaker outlet. Outlets covered: elevator settlement, spot/direct/forward and specialty sale, grade authority, buyer standing, livestock sale/processing/auction, custom work, machine sale and collateral, food-safety consumption (donation, neighbour sale, feed diversion, custom slaughter, salvage, insurance, collateral), and the ledger/NAV settlement core.

## Run identity

| Knob | Value |
|---|---|
| Seed | `1` (repeats `2`, `3`) |
| Ruleset | `realism_v1` |
| Opening scenario | `standard` (canonical opening) |
| Observability | `full` |
| Livestock detail | `herd` (audit default per the prompt; current source `src/farmbench/engine/run-config.ts#resolveLivestockDetail` defaults to `individual`, noted as a coverage caveat) |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 days for carryover, standing and year-boundary claims |

Runtime is **not re-probed**: no probe is authorized. No tests, lint, typecheck, `lat check`, full check or live provider was run. All verdicts below are source-derived; committed artifacts (`lat.md/`, `README.md`, `CHANGELOG.md`) and prior reports are used only where labelled.

## Evidence classes

- **source-verified** - read in current `src/farmbench/**` during this audit; exact symbols are cited.
- **committed-artifact** - stated by the checked-in `lat.md/` graph, `README.md` or `CHANGELOG.md`.
- **runtime-probed** - none. No probe was authorized or run.
- **historical** - the prior report in this folder, used only as a lead, never as current truth.

## Overall verdict

**Partially functional.**

The refusal and valuation spine is real and single-sourced: the engine quote is the payable authority and a lot's booked value is only a cost basis (`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`); one grade table backs every outlet (`src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS`, `#DEFAULT_GRADE_DISCOUNT`); one animal gate publishes stable codes (`src/farmbench/engine/livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES`); the elevator ticket is replay-keyed (`src/farmbench/engine/elevator.ts#elevatorSettlementTicketId`, `#persistElevatorSettlement`); processor slots and custom work settle exactly once (`src/farmbench/engine/livestock-processing.ts#processorSlotLedgerKey`, `src/farmbench/engine/finance.ts#customWorkCompletionKey`); pledged assets are refused until a recorded release (`src/farmbench/engine/lender.ts#lienSaleGuard`, `#lienSaleStatusForLot`, `#fishLienSaleGuard`); and the forced-liquidation basis is a published haircut table (`src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS`, `#forcedLiquidationNav`).

The defects are economic and edge-case, not structural: buyer standing is applied twice on one elevator ticket (F-07-03), the `delivery_miss` penalty fund is read and cleared but never written (F-07-04), the elevator ticket id blocks a legitimate second partial settlement of the same lot on the same day (F-07-05), the collection posting is structurally rather than journal-keyed (F-07-02), and a score-band buyer blacklist has no appeal action (F-07-06). The prior audit's F-07-01 is only partly resolved: a `buyer_default:<contractId>` marker now has a writer, but only from the farm's own forward shortfall, so buyer non-payment is still not an end-to-end event.

## Technical-support result

**Sound (PASS).** No harness fault, unbalanced ledger, caller-price path or dead refusal helper was found in the audited chain. Refusals return registered domain/handler codes through `src/farmbench/tools/tool-codes.ts#requireToolResultCode` and `#canonicalToolCode`; unknown codes throw loudly at the dispatcher seam instead of being silently reclassified.

## Economic result

**Partially sound (PARTIAL).** The distressed valuation is conservative and bounded (payable is the lower of booked value and the grade-adjusted quote; a zero quote pays zero), and forced liquidation cannot beat holding (`src/farmbench/engine/scoring.ts#terminalLiquidationBeatsHolding`). But one outlet double-applies standing, one published penalty seam is dead, one replay key over-blocks, and buyer-default semantics are narrower than the name and the read path imply. The committed reference year is unprofitable on all three seeds (historical/committed-artifact: `lat.md/validity-evidence.md`), so technical support is deliberately kept separate from economic viability.

## Coverage caveats

- No runtime replay, no seed execution and no live provider: every claim is a source read or a committed artifact.
- Specialty, insurance, co-op and community outlet handlers were traced at their gate call sites rather than line-by-line end to end.
- `web-client.md` and `operator-dashboard.md` are presentation surfaces with no settlement authority; they were read for completeness but do not change any verdict.
- Dynamic ids used in the documents are placeholders derived from persisted state (`L-<workOrderId>-ELEV`, `SETTLE-<workOrderId>-<year>-<day>-<lotId>`, `buyer_default:<contractId>`, `<processorId>:<year>-<day>`), never invented values.
