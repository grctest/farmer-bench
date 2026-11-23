# Stage 8 — Settlement and evidence

The final question is whether the value reaches cash, receivables, NAV or buyer standing in a way an agent can observe and a validity artifact can prove. In-session it does: cash moves through a balanced ledger, the line and finished lot are NAV buckets, and the spoilage haircut writes down NAV. But the only committed fixed-seed year is a grain script with no value-added field, no value-added driver exists, and the `sell_product` route leaves buyer standing untouched — so there is no committed 365-day evidence that this narrow strategy moves the score.

## What works

- Cash and ledger: `sellSpotLot` credits the `cash` account by `revenueCents`, credits `crop_sales` by gross revenue, recomputes `finance.cashCents` from `accountBalanceCents(ledger,'cash')`, and reduces lot quantity/value (`src/farmbench/engine/markets.ts:419,432-484`). The probe observed cash +42,500c on a 5 kg sale at 8,500c/kg.
- NAV: `collectRawSums` sums `lot.valueCents` into inventory and `structure.resaleValueCents` into structures (`src/farmbench/engine/scoring.ts:330-346`); `computeDetailedNav` adds per-lot lines (`:1067-1078`). The cheese structure is booked at 9,000,000c (`src/farmbench/engine/value-added-processing.ts:299-306`) and the finished lot at 93,500c (`:406-411,457-467`). Spoilage reduces that lot's NAV contribution by 60% (`:519-527`).
- Buyer standing (on one route): `sell_direct` clamps and stores `counterpartyStanding[channelId]` after a finished-good sale (`src/farmbench/tools/registry/market-channels.ts:588-612`) and feeds the prior score into pricing via `settledLotPriceCents` (`:523-535`). The premium is paid in cash at `:549-559`.
- Receivables are not used by the finished-good paths — both settle to `cash` directly (`markets.ts:126-136`, `market-channels.ts:549-559`), which is appropriate for an in-date finished lot.
- Committed reference: `docs/reference/scripted-year-baseline.json:9-44` records seed 1/2/3 profits +395,967 / +1,481,078 / +1,820,325 cents, all `profitable:true`, opening NAV 21,166,000c and one harvested crop lot — reproducibility evidence for the shipped script ([[lat.md/validity-evidence#Baselines]]).

## What is broken or missing for an AI agent

- **F-09 — no committed value-added season evidence.** The baseline's driver is `scripted_farm_year` with `harvestedCropLots:1` and no `valueAdded` field (`scripted-year-baseline.json:4,22,32,42`); `src/farmbench/runner/scripted.ts` has no processing/sale sequence. There is no `value_added` lifecycle driver or scenario band, so the published profit cannot be attributed to cheese/butter/canned/cured sales, and a value-added agent's score is unproven. [[lat.md/agent-readiness]] notes value-added reachability was remediated but not that a season was scored.
- **F-08 — buyer standing is route-dependent.** The prompt's `sell_product`/`sellFinishedGoodLot` path never calls `recordSaleReputation` (import at `markets.ts:58`, used only at `:539` on the spot path), so finished goods sold that way build no buyer reputation. Only `sell_direct` does (F-08).
- The value-added prices are not validity-evidenced: no `processed_*` catalog rows, no `SOURCE_REGISTER`/`PROVISIONAL_REGISTER` entries and no calibration band covers them (F-02; [[lat.md/validity#Calibration and performance]]). An agent cannot tell from published evidence whether 8,500c/kg for cheese is a defensible quote or a provisional constant.
- The spoilage haircut is a NAV-only write-down with no realised salvage cash (F-11), so a "hold past shelf life" experiment changes NAV but produces no observable loss-of-proceeds event beyond the rejection code.

## How to fix

1. Add a `value_added_year` lifecycle driver (or extend `scripted_farm_year`) that builds a line, sources a raw kg lot through tools, processes, sells in date, holds a lot to expiry, and publishes its score; add its seed-1/2/3 NAV and profit figures to `docs/reference/scripted-year-baseline.json` and verify them in `scripts/check-reference-year.ts`.
2. Call `recordSaleReputation` on the `sell_product` finished-good branch so both routes move buyer standing (F-08).
3. Move the prices into the catalog/calibration chain (F-02) and add a counterfactual asserting that an in-date sale raises cash while an expired lot leaves cash unchanged but lowers NAV via the haircut.
4. If salvage is intended, add a priced discount sale for spoiled lots so the haircut is realised rather than cosmetic (F-11).

## Evidence

Source-verified: `src/farmbench/engine/markets.ts:419,432-484`; `src/farmbench/engine/scoring.ts:330-346,1067-1078`; `src/farmbench/engine/value-added-processing.ts:299-306,406-411,457-467,519-527`; `src/farmbench/tools/registry/market-channels.ts:523-559,588-612`; `src/farmbench/tools/registry/markets.ts:58,539`; `docs/reference/scripted-year-baseline.json:4,9-44`; `src/farmbench/runner/scripted.ts` (no value-added sequence found by symbol search). `--seed 1` probe: +42,500c cash on the in-date sale, unchanged cash on the expired sale. Probe availability caveat: see F-10.
