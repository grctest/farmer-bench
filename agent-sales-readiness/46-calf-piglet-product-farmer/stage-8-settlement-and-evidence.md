# Stage 8 — Settlement and evidence

The question for the persona's full-season edge is whether a fixed-seed 365-day year demonstrates young-stock product value actually landing in cash, receivables, NAV or buyer standing. The committed reference year is profitable on all three seeds, but its scripted driver only sells crops and eggs — it contains **no young-stock product sale at all**. The dedicated seed-1 dispatcher probe in this audit supplies the missing product-level evidence for `beef-calf`, and confirms that `piglet` cannot be sold.

## What works

- `docs/reference/scripted-year-baseline.json:14-45` records completed 365-day runs with `profitCents` **+240,167** (seed 1), **+1,400,425** (seed 2) and **+1,761,889** (seed 3), all `profitable:true`, opening NAV 21,134,000¢ and one harvested crop lot each ([[lat.md/validity-evidence#Baselines]]). The 4-phase/365-day clock is 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`; [[lat.md/simulation#Phase clock]]).
- The fixed-seed probe directly demonstrates the young-stock value flow that the artifact omits: `process_livestock` minted a 2-head `beef-calf` lot worth 300,000¢ from catalog prices, `sell_product` settled 1 head at 157,500¢ gross / 157,106¢ net cash, and buyer reputation rose 50→52. That is a real, reproducible cash and standing effect through the public dispatcher on seed 1.
- Engine-authoritative pricing and caller-price rejection were both observed in that probe (`INVALID_SALE` for `priceCents`), so a profit-seeking agent cannot mint cash by supplying a price ([[lat.md/validity#Exploits, metamorphic, and counterfactual]]).
- The settlement machinery is general: spot cash, processor receivables collected at night, and fine/standing effects are all source-verified and partly probe-confirmed (Stage 7).

## What is broken or missing for an AI agent

- **F-07 — no young-stock sale in the reference year.** The scripted driver sells only crop lots and eggs (`src/farmbench/runner/scripted.ts:618-630`, `sell_product {product:'eggs'}`); there is no `beef-calf`, `pork` or `piglet` invocation anywhere in `scripted.ts` (grep across the file found no such product). `harvestedCropLots:1` in the artifact is the only production lot counted. The artifact therefore cannot evidence this persona's edge, only general farm-year profitability.
- **F-07 — stale documentation.** `lat.md/validity-evidence.md:11` says the shipped script "is profitable on one of the three seeds" and later "unprofitable on all three seeds"; `lat.md/agent-readiness.md:27` says "the reference still loses ~$50k on every seed". All three statements contradict the committed JSON (all seeds profitable). An agent calibrating expectations from the docs gets the wrong signal. [[lat.md/validity-evidence#Baselines]]
- **F-01/F-02 — the piglet half has no artifact or mechanic.** No reference seed, driver, or probe shows a piglet product sale; the substitute `pork` lot was worth 3,300¢ for two young pigs and its sale was rejected on seed 1. The persona's value flow is therefore demonstrably one-species-only.
- **No counterfactual/validity probe for young-stock products.** `src/farmbench/validity/counterfactual.ts` and the exploit suite ([[lat.md/validity#Exploits, metamorphic, and counterfactual]]) do not include a calf-vs-piglet product comparison, so a future regression that breaks `beef-calf` settlement or adds a broken `piglet` row would not be caught by V-gates.
- Probe availability note: the predicted EIO runtime failure did not occur; probes were reproducible via `node_modules/.bin/bun`. This is recorded as an Info finding rather than a blocker, and no probe outcome has been fabricated.

## How to fix

- Add a `youngstock_product_sale` lifecycle driver/scenario (alongside `scripted_farm_year`) that buys a calf and a piglet cohort, processes each into its catalog product, calls `sell_product`, and publishes its score band and cash/reputation band in `docs/reference/` ([[lat.md/agent-readiness]]).
- Reconcile the stale prose in `lat.md/validity-evidence.md:11` and `lat.md/agent-readiness.md:27` with the committed `scripted-year-baseline.json` values; publish which products each baseline actually exercises.
- After the F-01/F-02 fixes, add a seeded counterfactual asserting that a higher calf grade and a piglet product row each increase terminal NAV/cash versus a control, and wire it into the validity evidence bundle ([[lat.md/validity-evidence#Automated evidence assembly]]).

## Evidence

Source-verified: `docs/reference/scripted-year-baseline.json:14-45`; `scripted.ts:618-630` (eggs only, no young-stock sale); `clock.ts#PHASE_WINDOWS`; `lat.md/validity-evidence.md:11`; `lat.md/agent-readiness.md:27`. Seed-1 probe: calf lot 300,000¢ → sale 157,500¢ gross / 157,106¢ net cash, reputation 50→52; `piglet` → `UNKNOWN_ID`; pork lot 3,300¢ and sale `RESIDUE_REJECTED`. Dispatcher probe succeeded with `node_modules/.bin/bun` (no EIO). See folder README.
