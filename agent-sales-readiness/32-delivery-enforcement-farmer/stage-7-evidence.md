# Stage 7 — Evidence

The agent needs to compare cash, receivables and buyer standing across the default and enforced runs to prove the seam changes outcomes. The probe shows the gate definitely changes *control flow* and *metadata* — a default sale settles, an enforced undelivered sale is rejected, an enforced delivered sale reports buyer/lot/queue fields — but in the clean case the cash delta is identical (4,987 cents) and no buyer-standing change appears. The outcome difference is the required haul/booking costs and the rejection, not a delivery premium.

## What works

- **Default vs enforced cash is directly comparable.** Probe B (default) and probe E (enforced, delivered) both returned `OK` with cash +4,987 cents on the same 10 bu lot at a 500 c/bu quote (`revenue=5000`, `friction=13`). This is reproducible from source: both paths call `sellSpotLot` (`registry/markets.ts:518-538`) with `effectivePrice` derived from `settledLotPriceCents` (`:440-480`). [[lat.md/events-markets#Markets and prices]]
- **The gate changes visibility.** Default result data has no `buyer`, `deliveredLotId`, `queuedBu` or `queueWaitHours`; enforced result data adds them (`:680-702`). Probe E: `buyer=spot_elevator`, `deliveredLotId=L-P3`, `queueWaitHours=0`. An agent can observe that enforcement was active.
- **Buyer reputation is real and price-linked.** `recordSaleReputation` (probe E sale) bumps `state.reputation.counterparties['elevator'].score` via `reputation.ts:154-161`, and that score scales future quotes through `reputationPriceMultiplier` (`market-system.ts:828-832`). This is a genuine cross-sale standing effect.
- **Receivables are observable in principle.** `sellSpotLot` can settle to `'receivables'` (`markets.ts:386,424-428`), and scoring writes down deferred exposure via `deferredSaleClawbackCents` (`scoring.ts:801-818`), giving the audit a yardstick for deferred-vs-cash value. [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- **No cash premium for delivery.** Enforcing delivery adds freight (`logistics.ts:421-437`) and handling (`crop-haul.ts:31-42`) debits, which *reduce* cash, but no premium is paid for delivering: the enforced sale's `effectivePrice` uses the same market quote as the direct sale. A rational profit-seeking agent would prefer the default direct path.
- **No standing effect from a delivery miss on this sale.** The delivery window miss penalty writes `extendedSystems.marketSalePaths.counterpartyStanding` (`market-system.ts:568-635`, `registry/markets.ts:610-653`), but the enforced quote reads `state.reputation` (`reputation.ts:95-100`). Probe E shows no `buyerStanding` field on a clean sale; the two-run comparison cannot show a standing-driven cash difference.
- **No counterfactual harness for delivery enforcement.** `PROFIT_OPPORTUNITIES`/`buildObservation` expose no enforcement state, and no driver toggles it, so there is no committed two-run artifact comparing enforced vs default cash/NAV.
- **`DELIVERY_DEFERRED` is the only cash-blocking outcome and it is queue-dependent.** With no backlog (`queuedBu=0`), even an enforced sale settles immediately; the deferral at `registry/markets.ts:499-513` requires overbooking, which scope guardrails exclude from this audit.

## How to fix

- Add a delivery premium or basis adjustment to the enforced quote (or publish the haul/freight cost in result data) so enforced and default cash are meaningfully different and the seam is economically observable.
- Unify the two standing stores (Stage 5) so a missed delivery window lowers the enforced quote; always include `buyerStanding` and `buyerReputation` in enforced `sell_spot` result data.
- Add a `--delivery-enforcement` driver/scenario pair and a committed counterfactual artifact asserting enforced-vs-default cash, receivables and NAV, wired into `scripts/check-reference-year.ts` and the V-gates. [[lat.md/validity#Publication gates]]

## Evidence

Seed-1 probe: B default `delta=4987 dataHasBuyer=false dataHasDelivered=false`; D enforced-undelivered `DELIVERY_REQUIRED cashDelta=0`; E enforced-delivered `delta=4987 buyer=spot_elevator delivered=L-P3 eff=500 revenue=5000 friction=13`. Source: `registry/markets.ts:440-480,518-538,610-653,680-702`; `markets.ts#sellSpotLot:376-501`; `reputation.ts:95-100,154-161`; `market-system.ts:568-635,819-833`; `scoring.ts:801-818`. Runtime caveat: Info F-07 (intermittent EIO).
