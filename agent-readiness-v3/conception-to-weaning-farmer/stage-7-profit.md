# Stage 7 — Profit

Does a fixed-seed 365-day year reward reproductive management and punish gaps through weaned-head revenue, or is the calf crop cosmetic? `lat.md/scoring#NAV and outcomes` and `lat.md/finance#Ledger` are the anchors.

## Intended behavior

A calf-crop maximiser should see NAV rise with live, weaned, sold head and fall when colostrum/dystocia/neonatal care is missed. `[[src/farmbench/engine/scoring.ts#scoreFarmRun]]` is the single scoring authority and `[[src/farmbench/engine/facade.ts#navSnapshot]]` publishes NAV with a basis.

## What works now

- Ledger settlement is real and balanced. In probes, `buy_livestock` (−1,500,000 cents), `cull_livestock` (+216,970 cents), AI service fees, vet bills and processing receivables all posted to the ledger, and `finance.cashCents` tracked `accountBalanceCents(ledger, 'cash')`. `navSnapshot` returns a basis-tagged NAV (`holding` for a solvent run).
- Sale revenue reaches cash through catalog-controlled prices; caller-supplied price marks are rejected (`src/farmbench/tools/livestock/registry-livestock-sales.ts:153-162`).
- Fixed-seed runs are deterministic and the four-phase/365-day clock advances exactly (seed-1 probe reached `yearIndex:1, day:1` after 365 `advance_one_day` calls).

## What is broken or missing now

- **No profitability floor.** Seed-1 noop 365-day NAV fell from 26,586,000 to 21,178,013 cents (−$54,080). This matches the cross-persona post-v2 residual in `lat.md/agent-readiness`: fixed-cost/yield calibration leaves every reference seed in the red with no profitability floor. (CW-03, still-open by design/external data.)
- **Reproductive discipline does not move NAV.** Because colostrum fed/missed has no survival effect (CW-01), there is no weaned-head product (CW-02), and genetics/condition do not reach sale prices (breeding-genetics audit), a perfectly managed conception-to-weaning chain and a completely neglected one produce the same NAV trajectory apart from the care costs paid. The calf crop is cosmetic to the score.
- **The only head revenue is cull/meat value, not calf-crop value.** `cullValueCents` pays weight × price × condition factor; there is no premium for live births, weaning, colostrum cover or dystocia avoidance. Even a large calf crop is scored as generic head count plus cull value.
- The gains from avoiding losses are dwarfed by fixed household/debt/tax costs, so the benchmark cannot currently distinguish a good calf-crop agent from a passive one.

## Exact fixes

1. (Product/external-data decision) Calibrate fixed costs and livestock/yield baselines so at least one reference driver is profitable on seed 1; this is the standing cross-persona open item in `lat.md/agent-readiness` and cannot be closed with arbitrary constants.
2. Route weaned-head revenue into `[[src/farmbench/engine/scoring.ts#computeNav]]` via a `weanedCalfInventory` NAV bucket and a sale posting, so a larger weaned crop raises NAV (depends on CW-01/CW-02).
3. Add a survival delta to the ledger/NAV: `calvesFed` should reduce neonatal losses (Stage 5 fix) and each surviving weaned head should carry a catalog-priced value distinct from cull value.
4. Add a targeted regression test (under `tests/unit/agent-readiness-*.test.ts`) asserting that, on seed 1, a managed colostrum/dystocia season out-scores a neglected one; currently no such test exists.
