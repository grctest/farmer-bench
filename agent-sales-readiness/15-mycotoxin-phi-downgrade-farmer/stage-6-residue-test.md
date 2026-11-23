# Stage 6 — Residue test

The persona expects a residue failure to reject or reprice a lot. **It rejects, and it is real.** `residueTestOutcome` is invoked by the live `sell_product` livestock sale tool; a failure returns `RESIDUE_REJECTED` before any cash is booked, posts a $300 fine to `fines`/`cash`, records a `residue_test` violation and cuts `livestock_buyer` standing by 10. This is the strongest verified leg of the edge — though the helper is a sale-path internal, not a standalone tool the agent can call to pre-test a lot.

## What works

- `residueTestOutcome` (`src/farmbench/engine/food-safety.ts:98-172`) is seeded by lot id so a given lot is not re-rolled; withdrawal raises residue risk to 0.65 (`:88-90,116-118`), untraceable lots face 0.2 foreign-matter risk (`:92,119-122`), and a failure carries `RESIDUE_TEST_FINE_CENTS = 30_000` (`:86`). [[lat.md/compliance-trade#Food safety]]
- Live caller: `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:148,270-281`) passes seed/product/lot/clock, `matchingWithdrawalActive(...)` and `traceabilityComplete(testedLot)`. On failure it records `kind: 'residue_test'`, debits `fines` and credits `cash` by the fine (`:286-320`), decrements `counterpartyStanding['livestock_buyer']` by 10 (`:321-347`), and returns `code: 'RESIDUE_REJECTED'` with `reason`, `fineCents`, `finePosted`, `lotId` and new `buyerStanding` — no sale, no cash proceeds. [[lat.md/events-markets#Markets and prices]]
- `sell_product` is a registered public tool (`src/farmbench/tools/registry/markets.ts:1030-1045`, `order: 52`, domain `markets`, phase `M/A/E`), and [[lat.md/tool-catalog#Markets and logistics]] documents that crop products are redirected to `sell_spot`/`settle_elevator` while livestock products settle here. Caller price marks are rejected outright (`registry-livestock-sales.ts:156-168`), so the only price is the catalog base (`:691`).
- A passing sale echoes `residueTested: true` and the `traceabilityLotId` in result data (`:702-708`), so the agent can confirm the test ran. Grade also reaches cash here: `GRADE_MULTIPLIERS` (e.g. `sample: 0.6`) via `gradeMultiplier` folds into `productQualityMultiplier` (`:231-254,691-695`). [[lat.md/tool-catalog#Markets and logistics]]

## What is broken or missing for an AI agent

- **No standalone pre-test tool.** `residueTestOutcome` is an engine helper reached only through `sell_product`; there is no `test_residue` read tool and no `withdrawalActive` field on herd observations (stage 1), so an agent must commit to the sale — and risk the fine — to learn the outcome. [[lat.md/tool-catalog#Info, compliance, and systems]]
- **Repricing never happens; only rejection.** The failure path always returns `RESIDUE_REJECTED` with a fine; it never offers a discounted "as-is" price. That is a policy choice, but the persona's "reject **or reprice**" expectation is only half met.
- **Single lot sampled.** Only `lots[0]` is tested (`:269`); a sale spanning several lots is accepted or rejected on the first lot's residue state, and the $300 fine is flat regardless of quantity (`:86`). [[lat.md/validity#Calibration and performance]]
- **Fine is conditional on cash.** `finePosted` is false when `cashCents < fineCents` (`:290-309`), so a broke farm records a violation without paying; the buyer-standing cut still applies.

## How to fix

- Add a read-only `get_food_safety_status` tool exposing per-lot `residueTestRequired`, `withdrawalActive`, `traceabilityComplete` and the seeded outcome preview, with an `enablingTool: 'sell_product'`; this lets the agent respect withdrawal periods before risking a fine.
- Test every lot in the sale (or reject on the worst) and scale the fine within `RESIDUE_TEST_FINE_CENTS` caps; decide and document whether an "as-is" discounted settlement should exist.
- Add a seed-1 test that sells a treated-animal lot, asserts `RESIDUE_REJECTED`, cash unchanged except −$300, standing −10, and a control untreated lot that settles.

## Evidence

Source-verified: `food-safety.ts:86-172`; `registry-livestock-sales.ts:148-168,231-254,266-348,690-708`; `markets.ts:1030-1045`; `market-sale-paths.ts:200-221`. The single seed-1 driver probe (folder README) sold grain, not a residue-tested livestock product, so this verified-rejection finding is source + registered tool evidence, not a fabricated probe.
