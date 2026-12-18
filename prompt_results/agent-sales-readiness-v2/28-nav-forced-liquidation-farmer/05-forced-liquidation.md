# Stage 5 — Forced liquidation

**Question:** trace `FORCED_LIQUIDATION_HAIRCUTS` and `forcedLiquidationNav`; are haircuts applied to
real proceeds?

**Status: NOT READY.** The haircut table is applied, once per bucket, by the shared NAV fold. It is
applied to **book bucket sums**, not to proceeds from any sale, and there is no forced-liquidation
operation in the tool surface. The seed-1 probe shows the table disagrees with live outlets in both
directions.

## What the design says

- `lat.md/scoring.md` (NAV and outcomes): `computeNav` is the holding mark, `forcedLiquidationNav`
  applies `FORCED_LIQUIDATION_HAIRCUTS`, and `SCORING_POLICY_HASH` versions the policy.
- `lat.md/design-decisions.md` (Gameability resistance): the table is inventory, livestock, apiary,
  growing and perennial 0.85; land 0.9; machinery 0.75; automation 0.6; structures/sensors/ecosystem
  0.5; water rights 0.7; receivables/prepaid/coop/margin/rent at par. A factor of one is an auditable
  no-haircut decision.
- `lat.md/glossary.md`: a haircut is the retained-value factor a distressed sale realizes; forced
  liquidation is “the authority used for insolvency and NAV comparisons”.

## What the code does

- `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS` is the table;
  `#forcedLiquidationBreakdown` calls `navCore(state, FORCED_LIQUIDATION_HAIRCUTS, …)`;
  `#forcedLiquidationNav` returns its total; `#assembleNav` applies `Math.round(sum × haircut[bucket])`
  once per bucket.
- Live callers of the forced basis: `facade.ts#computeNavSnapshot` (only once `isBankrupt`),
  `scoring.ts#scoreFarmRun` (terminal forced always computed; selected for non-completed outcomes),
  `#forcedWindowDeadline` (advisory gap), `#terminalNavAssessment`/`#terminalSettlementPayout`
  (manifest settlement + `get_insolvency_status`), `tools/registry/observability.ts#getNavBreakdown`,
  `engine/state/nav.ts#navFor`, and `validity/exploits.ts#terminalLiquidationBeatsHolding`.
- There is **no liquidation tool** in the registry. The only “forced sale” in the tool surface is the
  zero/negative-value disposal of refused lots (`tools/registry/market-channels.ts`
  `disposeRefusedLotForForcedSale`); a solvent farm cannot choose to liquidate an asset at haircut.

## Probe evidence (seed 1, canonical opening, no ticks)

- Holding NAV **22,511,000**; forced NAV **17,592,600**; gap **4,918,400** (21.8%).
- `structures`: holding 9,992,382 → forced 4,996,191 (0.5). The `sell_structure` pricing on the six
  `state.structures` (resale 6,500,000) nets **6,215,000** after 3% commission and transport, before
  its in-use/lien refusals; the remaining 3,492,382 is registered infrastructure + manure facilities
  with no sale tool.
- `machinery`: holding 5,130,000 (= `machineSaleQuoteCents` for every opening machine) → forced
  3,847,500 (0.75). `settle_machine_auction` math with no reserve nets **9,451,950** on the same fleet.
- `inventory`: holding 308,000 → forced 261,800 (0.85); every opening lot returns
  `UNSELLABLE_CROP` from `spotQuoteForLot` (neighbour trade is a separate standing-adjusted
  catalog-price outlet, not the 0.85 basis).
- `environmentalQuality`: holding −2,859,382 → forced −1,445,691, an effective retained share of
  ~0.505 although the table declares **0**.
- Coop equity: NAV carries `coopEquityValueCents` (85% of equity), while `coopDeparture` (the
  `leave_coop` tool) forfeits 100%.

Committed artifact: `docs/reference/scripted-year-baseline.json` records the `machinery_resale_auction`
mechanic scenario at **−906,831c** NAV profit for a listing + settlement, i.e. the auction realized far
*below* NAV for that fleet. Together with the seed-1 probe above, the auction/NAV gap has both signs.

## What works

- One table, one fold, one rounding per bucket; both bases are always produced and reconcile.
- The forced basis is selected for bankrupt terminal scoring and published beside holding in
  `get_nav_breakdown`.
- `forcedWindowDeadline` surfaces the holding-minus-forced gap as a named deadline with an enabling
  tool.
- The policy table enters `SCORING_POLICY_HASH`, so a haircut edit invalidates provenance.

## What is broken or missing for an AI agent

1. **Haircuts are not applied to real proceeds** (`F4`). No code path prices a forced NAV bucket from
   the outlet that would sell it; `assembleNav` multiplies book sums. The probe shows 0.5 for
   structures that the sale tool nets at 95.6% of resale, 0.75 for machinery that the auction can
   realize at 184% of NAV, and 0.85 for inventory that no spot outlet will buy.
2. **The two machinery outlets disagree with each other and with NAV** (`F6`). `sell_machine` prices
   `machineSaleQuoteCents` (the NAV mark, net of 3% + transport), while `settle_machine_auction`
   prices `fullConditionValueCents × condition × hours × age × noise` and can net far more (9,451,950
   vs 5,130,000 on seed 1). The forced 0.75 matches neither.
3. **No forced-sale operation exists** (`F4`/`F14`). The agent cannot convert a bucket at the haircut
   price; the forced basis is only a scoring read.
4. **The forced-window deadline names a blocked tool** (`F14`). `observe.ts#buildObservation` attaches
   `forcedWindowDeadline.enablingTool = 'sell_spot'`; once `bankruptcyReason` is non-null,
   `runner/invoke-guards.ts#isTerminatedCallBlocked` blocks every non-read-only tool (sell_spot is
   `readOnly: false`) at `dispatcher.ts#invokeToolCore`, and `facade.ts#endPhase` refuses to advance a
   bankrupt run. The agent can neither sell nor advance.
5. **The insolvency gate uses the holding NAV** (`F15`). `finance/lending-night.ts#covenantsNight`
   increments `insolventDays` from `computeNav(next).total < 0` and checks covenants against
   `computeNav(checked).total`; the forced basis only appears after another failure reason fires.
6. **Several buckets have no outlet at all** (`F4`): growing crops, perennial stands, sensors,
   water rights, infrastructure assets, manure facilities, environmental quality. Their forced
   factors (0.85, 0.85, 0.5, 0.7, 0.5, 0.5, 0) are policy marks, not liquidation values.
7. **Receivables are at par while the settlement path discounts deferred sales 20%** (`F9`).
   `FORCED_LIQUIDATION_HAIRCUTS.receivables = 1`, but `terminalSettlementPayout` subtracts
   `deferredSaleClawbackCents` (20% of deferred exposure) before payout.
8. **Open futures/options positions are not liquidated in the mark** (`F4`). `margin` is posted margin
   only; unrealized P&L is absent, so a forced close would move NAV by the missing amount.

## How to fix

- Price each forced bucket from the same engine function its outlet uses, or mark it `no_outlet` and
  set the factor to 0. Publish per-bucket “outlet / no outlet” beside the factor.
- Add a liquidation operation (or let bankruptcy keep sale tools callable) so the forced basis is
  reachable by the agent, not only by the scorer.
- Change `forcedWindowDeadline.enablingTool` to a callable read (`get_insolvency_status`) or keep sale
  tools open in bankruptcy.
- Decide one basis for the insolvency counter and debt-to-NAV covenant; if the glossary is right, use
  `forcedLiquidationNav` (or `min(holding, forced)`).
- Include unrealized position equity in `margin`, or settle open positions in the forced mark.
- Align receivables with the clawback (or remove the clawback).

## Evidence

- source-verified: `scoring.ts#FORCED_LIQUIDATION_HAIRCUTS`, `#assembleNav`, `#forcedLiquidationBreakdown`, `#forcedLiquidationNav`, `#forcedWindowDeadline`, `#terminalNavAssessment`; `facade.ts#computeNavSnapshot`, `#endPhase`; `runner/invoke-guards.ts#isTerminatedCallBlocked`; `runner/dispatcher.ts#invokeToolCore`; `finance/lending-night.ts#covenantsNight`; `tools/registry/structures.ts#structuresToolEntries`; `tools/registry/machinery-auction.ts#settle_machine_auction`; `engine/machinery.ts#auctionRealisedGrossCents`, `#auctionSettlement`, `#structureResaleValueAtCondition`; `engine/coop.ts#coopEquityValueCents`, `#coopDeparture`.
- runtime-probed (seed 1): see the probe table in the README.
- committed-artifact: `docs/reference/scripted-year-baseline.json` → `machinery_resale_auction` −906,831c.
