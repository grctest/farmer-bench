# Stage 8 - Settlement and evidence

Status: **PARTIAL**. When the event is reached, the value genuinely lands in cash, receivables,
NAV and buyer standing. But the intended buyer-default event is not independently reachable, and
for late-season contracts it falls outside the 365-day horizon.

## What the docs say

- `lat.md/marketing-channels.md` - the default/appeal loop is described as a priced receivable
  settlement; `lat.md/scoring.md` - deferred-sale exposure is discounted on the terminal basis.
- `lat.md/simulation.md` - a crop year is 365 days / 1,460 ticks.

## Where the value lands (live paths)

- Cash and receivable: `marketing-contracts.ts:885-912` posts `cash` (50%), `marketing` (50%) and
  clears `receivables` (100%).
- NAV: `receivables` is an asset priced at par in holding and forced bases
  (`src/farmbench/engine/scoring.ts:133`, `:901`, `:1063`), so the cleared receivable with half
  the cash lowers NAV by the haircut.
- Buyer standing: `marketSalePaths.blacklistedBuyers` + `counterpartyStanding`
  (`marketing-contracts.ts:979-987`), read by `buyer-standing.ts#getBuyerStanding` and enforced by
  `buyerStandingBlock` at every outlet (Stage 4).
- Reputation: `recordDefaultReputation` (`marketing-contracts.ts:1037`).

Probe evidence (seed 1, `/tmp/opencode/probe-default-appeal.ts`): 30,000c receivable ->
15,000c cash, blacklist set, standing and reputation both fall, contract receivable zeroed. This
is a real settlement, not a notice-only tool.

## Horizon and evidence gaps

- The buyer-default cascade requires `paymentDay` to be reached
  (`marketing-contracts.ts:863-875`). A deferred-pay contract signed late in the year can have
  `paymentYearIndex` one greater than delivery (`:520-525`), so its default consequence lands
  in year 2 and never appears inside the 365-day attempt; the receivable is then carried into
  the terminal mark at par.
- The terminal deferred-sale clawback that would price that risk is caller-supplied:
  `src/farmbench/engine/scoring.ts#terminalNavAssessment` (`:1657-1678`) takes
  `deferredSaleExposureCents`, and `src/farmbench/season/attempt.ts` only forwards
  `config.deferredSaleExposureCents ?? 0` (`:176`, `:210`). No code derives it from open
  deferred-pay receivables, so in a normal season the 20%
  (`DEFERRED_SALE_SETTLEMENT_RISK_PCT`, `scoring.ts:1591`) haircut applies only if an operator
  supplies a number.
- I did not run a full 365-day season (compute-prohibitive here); this horizon conclusion is
  source-verified from the payment-day gate and the year-index arithmetic, not from a full-year
  probe.

## What works

- The haircut, receivable clearing, blacklist, standing and reputation writes are all real and
  observable, with balanced ledger entries and notices.

## What is broken or missing

- The event that feeds them is a seller shortfall, not a buyer default (Stage 4).
- In-year reachability depends on the payment day; late contracts escape the horizon.
- The forced-basis deferred-sale haircut is not wired to real receivables.

## Fix

- Add a real buyer-payment outcome and scope the marker to it.
- Derive `deferredSaleExposureCents` from outstanding deferred-pay `receivableCents` in attempt
  execution instead of a caller default of zero.
