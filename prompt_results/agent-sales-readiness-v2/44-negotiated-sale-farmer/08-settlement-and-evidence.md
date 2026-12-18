# Stage 8 - Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV
or buyer standing, or is the mechanic cosmetic?

## What works

- **source-verified** Value lands in cash and inventory: `settle_negotiated_sale` calls
  `sellSpotLot` (cash debit / crop-sales credit, inventory consumed) and then `recordBuyerSale`
  (`advanced-systems.ts:780-803`), which resolves to `COUNTERPARTY.elevator` through
  `standingKeyForBuyer` and calls `recordSaleReputation` (`buyer-standing.ts:243-252`).
- **probe** Seed `'1'`, pledged L-003, 1,000 kg at 12c: cash `10,000,000 -> 10,012,000`, lot
  removed. The mechanic is not a notice-only stub.
- **source-verified** The reservation is hidden from the agent but persisted and seeded, so the
  same seed/session/day reproduces the same session (`engine/negotiation.ts:206-242`).
- **source-verified** Expiry is a real lifecycle pass, not just a read: the Night finance pass expires
  sessions and emits `NEGOTIATION_EXPIRED` notices (`engine/financial-lifecycle.ts:214-244`).

## What is missing for an evidence claim

- **not-run** No full 365-day fixed-seed season was run in this audit (operator compute constraint;
  the test suite and golden runs are forbidden). No committed artifact shows a negotiated sale
  inside a completed year.
- **source-verified** The committed counterfactual for this exact persona is a proxy, not a
  negotiation. `44-negotiated-sale-farmer` is declared with `marketLens(...)` at
  `runner/lifecycle-drivers-environmental.ts:1412-1418`; `marketLens` (`:718-744`) stocks a corn lot,
  sets the market price to 550 vs 300 and runs `SALE_STEPS` (`:218-229`), which are `end_phase`,
  `end_phase`, `sell_spot`. No `open_negotiation`, `make_negotiation_offer` or
  `settle_negotiated_sale` call exists in the lens.
- **source-verified** Such hash-derived rows are explicitly marked `synthetic` and excluded from
  hold counts and means (`validity/counterfactual.ts:355-414`). The ten real-tool persona lanes
  (`validity/persona-lanes.ts:63-199`) do not include a negotiation lane.
- **committed-artifact** `lat.md/validity-evidence.md` records that all reference attempts are
  unprofitable on seed 3, so the persona lens is a relative-delta guard, not evidence of a
  profitable negotiated year.
- **source-verified** The negotiation calibration band (`negotiation-average-concession`,
  `validity/calibration-bands-late.ts:36-45`) observes only the mean of the four profile
  `per_round_concession_pct` values (`scripts/calibration-report.ts:916-919`). It cannot detect the
  flat-session problem in stage 3.

Verdict for this stage: **not cosmetic, but not evidenced end-to-end**. The cash and standing
effects are real in source and in the dispatcher probe; there is no fixed-seed year that exercises
the negotiation tools, and the one committed persona lane prices a market-price proxy instead.

## Fixes

1. Add a real-tool persona lane that runs `open_negotiation` -> `make_negotiation_offer` (several
   rounds) -> `settle_negotiated_sale` on a stocked lot, with a control arm that uses `sell_spot`,
   and assert a positive NAV/cash delta and a standing delta.
2. Add a 365-day reference attempt that includes at least one negotiated sale, with its terminal
   hash published beside the existing scripted-year baseline.
3. Extend the calibration observation to the session-level convergence (gap closed within
   `maxRounds`), not just the mean profile concession.
