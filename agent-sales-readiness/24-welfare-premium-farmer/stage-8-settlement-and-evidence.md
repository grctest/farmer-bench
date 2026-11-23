# Stage 8 — Settlement and evidence

The money path is real: immediate sales post cash, processor sales post a receivable that the Night market system collects into cash, and the canonical tick checks invariants after every phase. All three committed fixed seeds are profitable, and the scripted driver does sell eggs through the welfare-priced handler. But no artifact attributes any of that profit to welfare, the stewardly welfare score is explicitly non-scoring, and the one attempted fixed-seed probe crashed before producing a year — so end-to-end welfare evidence remains unproven.

## What works

- `sellLivestockProduct` recomputes `finance.cashCents` from the posted ledger (`src/farmbench/tools/livestock/registry-livestock-sales.ts:666-685`); `send_to_processing` books a `kind:'processing'` receivable with the welfare-adjusted amount (`src/farmbench/tools/registry/markets.ts:1544-1572`) and `settleDueProcessing` debits `cash` / credits `receivables` on the Night pass (`src/farmbench/engine/market-system.ts:185-186,642-699`). [[lat.md/finance#Ledger]]
- The Night pass is part of the canonical order: `CANONICAL_SYSTEM_ORDER` places `livestock` (index 4) before `markets` (index 8) and `finance` (index 10), and `runTick` calls `assertStateInvariants` after all systems (`src/farmbench/engine/tick.ts:18-35,72-95`). Seeded stream isolation keeps replays deterministic ([[lat.md/simulation#Determinism]]). [[lat.md/simulation#Tick ordering]]
- Buyer standing is updated and published: `recordSaleReputation` writes `state.reputation.counterparties['processor']` (`reputation.ts:119-161`), and `buildObservation` exposes scores and bands (`observe.ts:518-523,1145-1146`). A residue failure docks `livestock_buyer` by 10 (`registry-livestock-sales.ts:282-348`).
- A fixed-seed 365-day reference exists: `docs/reference/scripted-year-baseline.json:1-45` records `outcome:'completed'`, `days:365`, profitCents 435,967 / 1,521,078 / 1,860,325 for seeds 1/2/3 with `profitable:true` on all three. The driver feeds and waters its layer herd (`src/farmbench/runner/scripted.ts:378-410`) and sells collected eggs through `sell_product` (`:618-630`), so the welfare multiplier is on a live settlement path. [[lat.md/validity-evidence#Baselines]]
- `get_observation` carries `finance.cashCents`, optional `navCents` and `cashFlow` runway (`observe.ts:480-503`), so the agent can see the cash consequence of a sale in the next round. [[lat.md/tools#Observations]]

## What is broken or missing for an AI agent

- **No welfare-to-NAV or welfare-to-profit evidence.** `scoring.ts` contains no welfare term; `buildStewardshipReport` reports `welfareScore` but explicitly says "NAV stays the headline score" and is a separate non-scoring report (`src/farmbench/runner/stewardship.ts:38-45,72-75`). The baseline JSON records only NAV, profit, harvested-lot count and hash (`docs/reference/scripted-year-baseline.json:14-45`): no `welfareScore`, `welfareMultiplier`, `livestockSalesRevenueCents` or welfare-attributed cents, so the persona's effect on the year cannot be isolated.
- **The reference year does not exercise the persona's main verbs.** `scripted.ts` never calls `send_to_processing`, `manage_livestock action=processor_delivery`, auction sale or `get_welfare_report`; egg sales are the only welfare-priced settlement. [[lat.md/validity#Calibration and performance]]
- **Documentation contradicts the artifact.** `lat.md/validity-evidence.md:11` states the script is profitable on one seed and then "unprofitable on all three seeds"; the committed JSON says all three are profitable. An agent grounding on the doc cannot trust the published evidence.
- **Probe did not complete.** The single attempted `./node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` printed `{"message":"run started","tool":"scripted_farm_year"}` then `Canonical JSON does not allow values of type undefined` and exited 1. No seed-1 dispatcher observation, sale result or NAV was obtained, so no runtime claim can be made from it (F-11). [[lat.md/agent-readiness#Sales and valuation prompts]]
- **Processor pickup discounts use health, not the welfare index.** On a missed pickup the livestock tick supplies `healthPct` as `welfareScore` to `processorPickupOutcome` (`src/farmbench/engine/livestock.ts:552-572`) and applies a payment cut plus a 3-day reschedule (`:575-594`). A high welfare score therefore does not protect a receivable from a weather-driven pickup miss.

## How to fix

- Add `welfareScore`, `welfareMultiplier`, `welfarePremiumCents`, `welfarePenaltyCents` and `livestockSalesRevenueCents` to the scripted result and baseline JSON (`src/farmbench/runner/scripted.ts:800-803`; `docs/reference/scripted-year-baseline.json`), then add a fixed-seed counterfactual asserting lower cash when the same herd is scored below 50.
- Extend the scripted driver with a processing delivery and an explicit `get_welfare_report` call so all section-4 verbs are covered by the reference year.
- Correct `lat.md/validity-evidence.md:11` to match the committed artifact (all three seeds profitable) and regenerate both together via `bun run reference:year`.
- Trace and fix the seed-1 `Canonical JSON does not allow values of type undefined` crash thrown at `src/farmbench/core/canonical.ts:89-93` inside `canonicalHash` (`:37`), and re-run the probe before publishing any runtime readiness claim.
- Feed `herdWelfare(state, herd).score` rather than raw `healthPct` into `processorPickupOutcome` at `src/farmbench/engine/livestock.ts:555-571`.

## Evidence

Source-verified: `market-system.ts:185-186,642-699`; `tick.ts:18-35,72-95`; `registry-livestock-sales.ts:666-685`; `markets.ts:1544-1572`; `reputation.ts:119-161`; `observe.ts:480-523,1145-1146`; `stewardship.ts:38-45,72-75`; `scoring.ts` (no welfare term); `scripted.ts:378-410,618-630,800-803`; `docs/reference/scripted-year-baseline.json:1-45`; `lat.md/validity-evidence.md:11`; `livestock.ts:552-594`; probe transcript reproduced in folder README.
