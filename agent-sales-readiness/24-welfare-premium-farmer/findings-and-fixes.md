# Findings and fixes — welfare-premium farmer

Severity-ranked findings from a source-verified audit of the welfare-to-price loop. Every section-4 symbol and every named helper in [[lat.md/livestock-systems#Welfare and husbandry]] and [[lat.md/tool-plumbing#Livestock sales and processing]] was opened in source and its callers traced across `src/` and `tests/`, along with dispatcher registration, processor-slot binding, receivable settlement and simulation tick order. One fixed-seed probe was attempted and failed before completing a year; no live model provider was used. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Info (works) | Verified: `welfarePremiumMultiplier` is live in two sale handlers, its premium/penalty reaches cash/receivables, and caller prices are rejected. | 2–4, 7 |
| F-02 | **High** | `send_to_processing` bypasses `processorDeliveryAcceptance`; sub-50 loads are accepted with only a graded haircut. | 5, 6 |
| F-03 | Medium-High | Two incompatible welfare price curves and duplicate 50-point floors; no single authoritative standard. | 4, 5 |
| F-04 | Medium-High | The only hard delivery gate lives on an undocumented `manage_livestock` action with unexposed weight/capacity args. | 6 |
| F-05 | Medium-High | `buildObservation` exposes no welfare score, 65/50 thresholds or pre-sale terms; no hint to `get_welfare_report`. | 1, 4 |
| F-06 | Medium-High | `farmMeetsWelfareStandard`, `welfareIndex`, `livestockWelfare` and external uses of `WELFARE_MINIMUM_STANDARD` are dead; docs claim otherwise. | 3, 5 |
| F-07 | Medium | `channel:'processor'`, `transport`, `pickupDay` are advertised but ignored; `processorPickupFromSale` has no production caller. | 6, 7 |
| F-08 | Medium | Auction/cull channels ignore the welfare band; low scores do not record a welfare violation or change buyer standing. | 3, 4 |
| F-09 | Medium | No welfare-attributed cash/NAV evidence; baseline docs contradict the committed artifact. | 8 |
| F-10 | Medium | Care-to-score effect is not observable or persisted; score decay and range-housing retrofit are unavailable mid-season. | 2 |
| F-11 | Info (Low) | Fixed-seed dispatcher probe could not complete (`Canonical JSON does not allow values of type undefined`); seed-1 runtime evidence unavailable. | 8 |
| F-12 | Low | Processor pickup discounts key off raw `healthPct`, not the derived welfare index. | 8 |

---

## F-01 — Info (works) — welfare band reaches cash and caller prices are rejected

- **Evidence:** `welfarePremiumMultiplier` (`src/farmbench/engine/livestock-welfare.ts:63-79`) has exactly two production callers: `registry-livestock-sales.ts:452-453` (import `:44-47`) and `markets.ts:1522-1523` (import `:37-39`). Both multiply it into catalog-derived revenue (`registry-livestock-sales.ts:551-557`; `markets.ts:1461-1498,1524-1526`) and post real entries (`registry-livestock-sales.ts:643-685`; `markets.ts:1556-1572`, collected by `market-system.ts:642-699`). Caller price keys are rejected via `PRODUCT_PRICE_ARGS` (`registry-livestock-sales.ts:100-110,156-168`). `husbandry_task` → `recordCareTask` → `careStatus` → `herdWelfare` is a live upward path (`animal-care.ts:208-262`; `care.ts:213-332`; `livestock-welfare.ts:110-140`). [[lat.md/livestock-systems#Welfare and husbandry]]
- **Effect:** A score above 65 pays up to +8% and a score below 50 loses up to 10% on both public welfare-priced sale routes; care investment genuinely moves the score that sets the multiplier. The suspected "advisory-only premium" is false.
- **Fix:** None required; preserve these callers when refactoring and add regression tests asserting a >65 sale out-cashes an otherwise identical 50–64 sale.

## F-02 — High — main processing route skips the welfare acceptance gate

- **Evidence:** `send_to_processing` (`src/farmbench/tools/registry/markets.ts:1361`) checks `saleGateForHerd` and slot capacity (`:1396-1460`) but never imports or calls `processorDeliveryAcceptance`; its only production caller is `manageLivestockDepth` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:452-461`). The opportunity catalog recommends `send_to_processing` (`src/farmbench/engine/profit-opportunities.ts:150-155`).
- **Effect:** A sub-50 herd is accepted for processing on the advertised tool, receiving at most the graded 0.9–1.0 haircut, never the `DELIVERY_REJECTED` outcome. The persona cannot rely on the standard to block a bad load through the normal surface.
- **Fix:** Call `processorDeliveryAcceptance` in `send_to_processing` before the slot lookup (`markets.ts:1432`) with `herdWelfare(state, herd).score`, `checkLivestockSaleAllowed`, `herdQuarantined` and the slot/day, and return `DELIVERY_REJECTED` before any receivable is booked.

## F-03 — Medium-High — duplicate floors and two different penalty curves

- **Evidence:** `WELFARE_MINIMUM_STANDARD = 50` (`livestock-welfare.ts:18`) is used only inside that file (`:65,67,156`); `processorDeliveryAcceptance` declares `DELIVERY_WELFARE_FLOOR = 50` (`src/farmbench/engine/livestock-processing.ts:28,341,369`) and hardcodes its own `>= 65` / `< 50` premium branch (`:366-371`) instead of importing `welfarePremiumMultiplier` or `WELFARE_PREMIUM_FLOOR`.
- **Effect:** The same score of 49 yields ~0.998 on `sell_product`/`send_to_processing` but a flat 0.9 **and rejection** on `manage_livestock action=processor_delivery`. Values can drift silently because there is one authoritative constant only within `livestock-welfare.ts`. [[lat.md/livestock-systems#Welfare and husbandry]]
- **Fix:** Import `WELFARE_MINIMUM_STANDARD`, `WELFARE_PREMIUM_FLOOR` and `welfarePremiumMultiplier` into `livestock-processing.ts`; delete `DELIVERY_WELFARE_FLOOR` and the inline premium, keeping only the rejection reasons and weight penalty.

## F-04 — Medium-High — hard gate hidden behind an undocumented action

- **Evidence:** `manageLivestockDepth` receives `action='processor_delivery'` via `manageLivestock`'s fallback chain (`src/farmbench/tools/livestock/registry-livestock.ts:162-174`) from the `manage_livestock` tool; its description lists many actions but not `processor_delivery` (`src/farmbench/tools/livestock/livestock.ts:17`). The fallback keys for `manage_livestock` (`input-schema-fallbacks.json`) omit `minWeightKg`/`maxWeightKg`/`dailyCapacityHead`, and the handler defaults them to 0/10,000/500 (`registry-livestock-depth.ts:455-456,469-473`), so the weight gate always passes.
- **Effect:** An agent can only discover the enforcing branch by guessing an action string, and cannot exercise its weight or capacity controls through the provider-facing schema. [[lat.md/tool-catalog#Field and animals]]
- **Fix:** Add `processor_delivery` with its arguments to the `manage_livestock` description and fallback schema; alternatively promote it to a first-class `deliver_to_processor` tool that calls `processorDeliveryAcceptance` and `processorPickupFromSale`.

## F-05 — Medium-High — orientation cannot see the welfare edge

- **Evidence:** `HerdObservation` (`src/farmbench/engine/observe.ts:193-210`) and the `herdCare` assembly (`:813-857`) carry no score/band/threshold; `Observation` has a `reputation` view (`:518-523,1145-1146`) but no welfare slice. `get_welfare_report` (`animal-care.ts:498-533`) is the only read path, and `visibleProfitOpportunities` never names it (`src/farmbench/engine/profit-opportunities.ts:133-168`). [[lat.md/tools#Observations]]
- **Effect:** The agent cannot tell from `get_observation` that a premium is available, that a penalty is about to fire, or what the 65/50 cutoffs are; it must already know to call a separate tool.
- **Fix:** Add `Observation.welfare` from `farmWelfare(state)` with per-herd score/band/multiplier and the two constants, a `welfareAlerts()` source with `enablingTool: 'get_welfare_report'`, and pre-sale price/grade/slot fields in the `livestock_processing` opportunity.

## F-06 — Medium-High — published helpers are dead and the docs misdescribe them

- **Evidence:** `farmMeetsWelfareStandard` (`livestock-welfare.ts:209-211`), `welfareIndex` (`:228`) and `livestockWelfare` (`:230`) have no callers in `src/` or `tests/`; grep finds `WELFARE_MINIMUM_STANDARD` only at `:18,65,67,156`. [[lat.md/livestock-systems#Welfare and husbandry]] states `welfareIndex` aggregates the score and `farmMeetsWelfareStandard` gates the premium; the premium is actually gated by a direct `welfarePremiumMultiplier` call (`registry-livestock-sales.ts:452-453`).
- **Effect:** A doc-driven agent may believe a farm-wide gate exists when it does not; any future change to those helpers cannot affect a run.
- **Fix:** Either wire `farmMeetsWelfareStandard` into both sale handlers before pricing, or delete it and both aliases and correct the lat.md section to name `herdWelfare`/`farmWelfare` as the only live aggregators. Make `WELFARE_MINIMUM_STANDARD` the imported floor used by the processor gate (F-03).

## F-07 — Medium — advertised sale arguments are inert and the pickup helper is dead

- **Evidence:** `sellLivestockProduct` restricts `channel` to honey (`registry-livestock-sales.ts:175-212`) and never reads `transport`, although both are in the `sell_product` fallback keys (`input-schema-fallbacks.json`); `send_to_processing` hardcodes `dueDay = state.clock.day + 14` (`markets.ts:1544`) despite advertising `pickupDay`. `processorPickupFromSale` (`livestock-processing.ts:35-56`) is imported only by `tests/unit/engine/w6-livestock-environment.test.ts:28,224`; `markets.ts:1544-1555` duplicates its logic inline. [[lat.md/tool-plumbing#Livestock sales and processing]]
- **Effect:** An agent asking for a processor channel, a careful transport or a specific pickup day silently gets different behaviour; documented helper coverage is illusory.
- **Fix:** Route `channel:'processor'` through `processorPickupFromSale` + `processorDeliveryAcceptance`, wire `transport` into `transportWelfare`, honour a bounded `pickupDay`, and remove the duplicate inline item construction.

## F-08 — Medium — welfare band missing on two channels and no standing/violation consequence

- **Evidence:** The `sell` action prices with `transport.payoutMultiplier` only (`registry-livestock.ts:1348-1360`) and the auction path with `auctionSale` plus transport (`registry-livestock-depth.ts:278-341`); neither calls `welfarePremiumMultiplier`. `recordWelfareViolation` is called only on transport violation/euthanasia (`registry-livestock.ts:1364-1366`; `animal-care.ts:750`), not for a sub-50 sale; `recordSaleReputation` gains +1/+2 from revenue only (`reputation.ts:154-161`). [[lat.md/compliance-trade#Food safety]]
- **Effect:** The persona's edge vanishes on auction/cull channels, the published $200 welfare fine (`compliance.ts:711,735`) is unreachable from its loop, and high welfare does not improve buyer terms.
- **Fix:** Apply the shared welfare multiplier in both handlers, call `recordWelfareViolation` on sub-50 sales, and apply `reputationPriceMultiplier` (`reputation.ts:61-64`) in `sellLivestockProduct` so standing feeds back into price.

## F-09 — Medium — no welfare-attributed evidence; validity docs contradict the artifact

- **Evidence:** `docs/reference/scripted-year-baseline.json:14-45` has only NAV/profit/hash/harvested lots; `scripted.ts:800-803` returns `livestockSalesRevenueCents` but the baseline omits it. `scoring.ts` has no welfare term; `stewardship.ts:38-45,72-75` reports welfare as non-scoring. `lat.md/validity-evidence.md:11` says profitable on one seed and then unprofitable on all three, while the JSON says `profitable:true` for all three.
- **Effect:** The profitable fixed-seed result cannot be attributed to welfare, and an agent reading the docs gets a contradictory picture of benchmark readiness.
- **Fix:** Add welfare and livestock-sales fields to the scripted result and baseline, add a premium-vs-control counterfactual on seed 1, and regenerate the JSON and the doc sentence together via `bun run reference:year`. [[lat.md/validity-evidence#Baselines]]

## F-10 — Medium — care effect is unobservable and partly irreversible

- **Evidence:** `herdWelfare` is pure and no field stores a score or score history (`livestock-welfare.ts:81-166`); `husbandry_task` does not report a before/after score (`animal-care.ts:208-262`). `careStatus` penalises feed/water older than 1 day and bedding older than 7 days (`care.ts:221-231`), and the observation only lists due reasons (`observe.ts:813-857`). `buy_livestock` accepts `housing` only at purchase (`registry-livestock-sales.ts:827-839`).
- **Effect:** Care investment cannot be planned against a visible target, decay is invisible until the sale, and confined stock cannot be upgraded to the 20-point range band mid-season. [[lat.md/community-welfare#Animal care]]
- **Fix:** Return before/after scores from care tools, persist a bounded welfare history written by the livestock tick, add decay alerts with `enablingTool: 'husbandry_task'`, and add a paid range-retrofit action validated by `checkHousingCapacity`.

## F-11 — Info (Low) — fixed-seed probe unreproducible

- **Evidence:** One attempt of `./node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` emitted `{"timestamp":...,"message":"run started","tool":"scripted_farm_year"}`, then `Canonical JSON does not allow values of type undefined` and exited 1. That message is thrown by `src/farmbench/core/canonical.ts:89-93` inside `canonicalHash` (`:37`). The brief also warns of intermittent 9p `EIO reading .../src/farmbench/core/rng.ts` failures on this mount. No live model provider was invoked.
- **Effect:** No fresh seed-1 dispatch, sale result, NAV or welfare value could be observed; all findings rest on source-verified caller chains and the committed baseline artifact.
- **Fix:** Trace the `undefined` value reaching `canonicalHash` (`src/farmbench/core/canonical.ts:37,89-93`), retry the probe on a non-flaky mount, and attach the resulting transcript before making any runtime readiness claim. [[lat.md/validity-evidence#Baselines]]

## F-12 — Low — pickup penalty keys off health, not welfare

- **Evidence:** `createLivestockSystem` supplies `healthPct` (default 100) as `welfareScore` to `processorPickupOutcome` (`src/farmbench/engine/livestock.ts:552-572`) and cuts the receivable plus reschedules 3 days on a miss (`:575-594`).
- **Effect:** A high derived welfare score does not reduce weather-driven pickup risk or protect the welfare-adjusted receivable; the field name implies a welfare link that does not exist.
- **Fix:** Pass `herdWelfare(state, herd).score` for the matching species at `livestock.ts:555-563`, or rename the parameter to `healthScore` and document the separation.

## Recommended fix order

1. **F-02, F-03, F-04** — put one authoritative welfare gate and one price curve on the advertised processing route, and expose the enforcing action/arguments; without this the persona's minimum standard is not enforced where the agent will look.
2. **F-05, F-06** — surface score, thresholds, buyer status and enabling tools in `buildObservation` and remove or wire the dead helpers so the agent can perceive and trust the mechanic.
3. **F-07, F-08** — make advertised sale arguments real, route all four channels through the same welfare pricing, and connect low scores to violations and standing.
4. **F-09, F-10** — publish welfare-attributed cash/NAV evidence with a counterfactual, correct the contradictory validity doc, and make care effects observable and reversible.
5. **F-11, F-12** — fix the seed-1 canonical-JSON crash, re-run the dispatcher probe, and align the pickup penalty with the derived welfare index before any runtime readiness claim.
