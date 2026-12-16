# Findings and fixes

Severity: **High** = blocks or mints value; **Medium** = reachable but wrong or
unobservable; **Low** = advisory/provenance/evidence debt.

## F1 (Low) — Cash-bid and weight routes are advisory-only

- **Where:** `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`
  (`action: 'bid'`, `action: 'weight'`), backed by
  `src/farmbench/engine/market-rhythm.ts#cashBidCents` and `#weightClassAdvice`.
- **Observed:** both branches return the input state unchanged; they mutate no
  inventory, cash or standing. `lat.md/events-markets.md` documents them as
  advisory, but under this audit's rule an advisory-only helper is a finding.
- **Fix:** keep them read-only (a bid must not move cash) but make the read
  connective: return a pre-built `place_limit_order` argument set (crop, lotId,
  quantity, limit = bid) so the advisory can be executed in one step, and label
  it `advisory: true`.

## F2 (Medium) — Weight advice is unpriced at the sale outlet

- **Where:** `src/farmbench/engine/market-rhythm.ts#weightClassAdvice` →
  `registry/market-rhythm.ts` (`enablingTool: 'send_to_processing'`).
- **Observed:** the advice says `sell` but publishes no expected payout;
  processing prices are state-derived elsewhere
  (`src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`,
  `#cullSettlementCents`), so the agent must guess whether selling pays.
- **Fix:** include the herd's current cull/processor quote in the `weight`
  result (reuse `src/farmbench/tools/livestock/registry-livestock.ts#cullQuoteForHerd`
  and the processor acceptance readout), and name the exact tool + arguments.

## F3 (Low) — No committed signal-vs-naive sale artifact

- **Where:** `docs/reference/scripted-year-baseline.json` lens set.
- **Observed:** the execution path is deterministic, but nothing committed shows
  a bid/advice-timed sale outperforming an untimed one.
- **Fix:** add a paired lens through
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`
  (arm A parks a limit at the bid, arm B sells at the prior close) and regenerate
  the reference artifact.

## Non-findings (checked, no defect)

- Bid is anchored to a real close/lot quote and seeded on `markets.report`.
- Weight advice is threshold-driven, not constant.
- `place_limit_order` moves no cash; `settleLimitOrdersNight` executes at the
  canonical quote.
