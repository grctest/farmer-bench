# Findings and fixes — welfare-premium farmer

Severity-ranked findings from an original, source-verified audit of the welfare-to-price loop against the current tree. Every section-4 symbol and every helper named in [[lat.md/livestock-systems]] and [[lat.md/tool-plumbing]] was opened in source and its callers traced across `src/` and `tests/`; dispatcher registration, processor-slot binding, receivable settlement and the tick order were checked. The single fixed-seed probe was blocked by shared-mount EIO; no live model provider was used. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | `processorTransportSettlement` — the canonical helper that enforces the welfare floor on both score and journey — has no caller; `send_to_processing` uses a caller-declared transport multiplier. | 6 |
| F-02 | Medium-High | `farmMeetsWelfareStandard`, `welfareIndex`, `livestockWelfare` and `recordWelfareViolation` are published with no live callers; docs describe them as live gates. | 3, 5 |
| F-03 | Medium | Orientation shows score/band/multiplier but not the 65/50 thresholds or an enabling hint for `get_welfare_report`. | 1 |
| F-04 | Medium | Care actions move care state but report no before/after welfare score; no score history or decay alert. | 2 |
| F-05 | Medium | Auction/cull channels ignore the welfare band and record no welfare violation on a sub-50 sale. | 4, 7 |
| F-06 | Medium | No welfare-attributed cash/NAV evidence; the baseline welfare scenario uses `sell_spot` on a crop lot. | 8 |
| F-07 | Low | Night pickup misses derive `welfareScore` from raw `healthPct`, not the derived welfare index. | 6, 8 |
| F-08 | Info (works) | Verified: premium/penalty to cash, shared floor and single curve, live delivery rejection, real processor pickup, caller-price rejection, observation slice. | all |
| F-09 | Info | Fixed-seed probe unreproducible (shared-mount EIO); no result fabricated. | all |

---

## F-01 — High — canonical welfare-floor transport helper is dead

- **Evidence:** `processorTransportSettlement` (`src/farmbench/engine/livestock-processing.ts:595-628`) routes the load through `transportWelfare`, enforces `DELIVERY_WELFARE_FLOOR` on both the starting score and the journey score (`:608-612`), and zeroes payout with `DELIVERY_WELFARE_BELOW_FLOOR` on rejection (`:622-626`). A source-wide caller search finds no production caller. `send_to_processing` instead reads `transport`/`transportCondition` from the caller (`src/farmbench/tools/registry/markets.ts:1051-1052`) and applies a flat `careful → 1.02`, `poor → 0.9` multiplier (`:1067-1072`) to the real receivable (`:1112-1115`). [[lat.md/livestock-systems#Movement, processing, and reportables]]
- **Effect:** the documented transport-welfare parity is inert; an agent can self-declare careful transport for a 2% uplift on a real receivable, and a journey that drops below the welfare floor is not rejected on this route.
- **Fix:** call `processorTransportSettlement` in `send_to_processing` with `herdWelfare(state, herd).score`, reject the `DELIVERY_WELFARE_BELOW_FLOOR` code before booking the receivable, and remove the caller-controlled flat multiplier. Add an exploit test that argument-only transport cannot raise cash. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]

## F-02 — Medium-High — published welfare aggregators are dead

- **Evidence:** `farmMeetsWelfareStandard` (`src/farmbench/engine/livestock-welfare.ts:240-242`), `welfareIndex` (`:259`), `livestockWelfare` (`:261`) and `recordWelfareViolation` (`:251-256`) have no callers in `src/` or `tests/`. The live path calls `herdWelfare`/`farmWelfare` directly (`src/farmbench/tools/livestock/registry-livestock-sales.ts:563,571-572`; `src/farmbench/engine/observe-alerts.ts:1340`). [[lat.md/livestock-systems#Welfare and husbandry]] describes `welfareIndex` as the aggregate that gates the premium; in current source the premium is gated by a direct `welfarePremiumMultiplier(score)` call.
- **Effect:** a doc-driven agent may believe a farm-wide welfare gate exists when it does not; any future change to those helpers cannot affect a run, and sub-50 sales never record a welfare violation.
- **Fix:** either call `farmMeetsWelfareStandard` in both sale handlers before pricing and `recordWelfareViolation` on sub-50 sales, or delete the helpers and aliases and correct [[lat.md/livestock-systems#Welfare and husbandry]] to name `herdWelfare`/`farmWelfare` as the only live aggregators.

## F-03 — Medium — orientation omits the thresholds and enabling hint

- **Evidence:** `HerdObservation.welfare` (`src/farmbench/engine/observe.ts:232-237`) carries `score`, `band`, `premiumMultiplier` and `eligible`; it is assembled at `src/farmbench/engine/observe-alerts.ts:1340-1367`. `WELFARE_MINIMUM_STANDARD = 50` and `WELFARE_PREMIUM_FLOOR = 65` (`livestock-welfare.ts:18,21`) are not in the observation. `get_welfare_report` (`src/farmbench/tools/registry/animal-care.ts:519`) is the only read path, and `src/farmbench/engine/profit-opportunities.ts` does not name it. [[lat.md/tools#Observations]]
- **Effect:** the agent cannot tell from `get_observation` that a premium is available, that a penalty is about to fire, or where the cutoffs are; it must already know to call a separate tool.
- **Fix:** add the two constants and per-herd `welfareMultiplier`/`meetsMinimumStandard` to `Observation.welfare`, add a `welfareAlerts()` source with `enablingTool:'get_welfare_report'` / `husbandry_task`, and name the report tool in the livestock-sales opportunity. [[lat.md/tool-domains#Schema fallbacks]]

## F-04 — Medium — care actions give no score feedback

- **Evidence:** `husbandry_task` (`src/farmbench/tools/registry/animal-care.ts:216-294`) charges `spec.costCents` (`:257-269`) and calls `recordCareTask` (`:270`); it returns no before/after welfare score. `herdWelfare` (`livestock-welfare.ts:84-197`) is pure and no field stores a score or score history; `careStatus` penalises stale feed/water/bedding (`:138-164`) but the observation only lists due reasons (`observe.ts#HerdObservation`). [[lat.md/community-welfare#Animal care]]
- **Effect:** care investment cannot be planned against a visible target, decay is invisible until sale, and the agent cannot verify that its spend moved the score that sets cash.
- **Fix:** return `beforeScore`/`afterScore` from care tools, persist a bounded welfare history on the livestock night pass, add decay alerts with `enablingTool:'husbandry_task'`, and add a seed-1 test that repeated care moves a herd from below 50 to above 65 and raises sale cash.

## F-05 — Medium — auction/cull channels ignore the welfare band

- **Evidence:** the `sell` action and auction path (`src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/tools/livestock/registry-livestock-depth.ts#auctionSale`) price through `auctionSale`/`cullSettlementCents` and `transportWelfare`, not `welfarePremiumMultiplier`. `recordWelfareViolation` is never called on a sale (F-02), and `recordSaleReputation` (`src/farmbench/engine/reputation.ts#recordSaleReputation`) gains from revenue only. [[lat.md/community-welfare#Counterparty reputation]]
- **Effect:** the persona's edge vanishes on auction/cull outlets, and a sub-50 sale carries no buyer-visible welfare consequence even though the processor route would reject it.
- **Fix:** apply the shared `welfarePremiumMultiplier` in every livestock outlet, call `recordWelfareViolation` on sub-50 sales, and apply `reputationPriceMultiplier` so standing feeds back into price. [[lat.md/livestock-systems#Movement, processing, and reportables]]

## F-06 — Medium — no welfare-attributed season evidence

- **Evidence:** `docs/reference/scripted-year-baseline.json:176-208` (`certification_welfare_sale`) calls `apply_certification`, `get_welfare_report`, two `end_phase` steps and `sell_spot` on a crop lot — it never calls a livestock sale tool, so no welfare multiplier is applied. The artifact has no welfare score or `welfareMultiplier` field, and `src/farmbench/engine/scoring.ts#scoreFarmRun` has no welfare term (`stewardship.ts` reports welfare as non-scoring). [[lat.md/validity-evidence#Baselines]]
- **Effect:** the published profitable/mechanic results cannot show that welfare management pays, and the agent has no seed-1 target to beat.
- **Fix:** add a welfare scenario that raises one herd above 65 and sells it via `sell_product`, publish its `welfareScore`, `welfareMultiplier`, `cashCents` and hash, and add a paired below-50 arm asserting lower cash. [[lat.md/validity#Calibration and performance]]

## F-07 — Low — night pickup penalty keys off health, not welfare

- **Evidence:** `src/farmbench/engine/livestock.ts:595-603` derives `welfareScore` as the mean of `herd.healthPct ?? 100` and passes it to `processorPickupOutcome` (`:604-611`), which reschedules/reduces the receivable on a miss. The derived `herdWelfare(state, herd).score` is not used.
- **Effect:** a high derived welfare score does not reduce weather-driven pickup risk, and the field name implies a welfare link that does not exist; the persona's care investment does not protect its receivable on this path.
- **Fix:** pass `herdWelfare(state, herd).score` for the matching species at `livestock.ts:595-603`, or rename the parameter to `healthScore` and document the separation. [[lat.md/machinery-labor#Acquisition and auctions]]

## F-08 — Info (verified working, no fix required)

- `welfarePremiumMultiplier` (`livestock-welfare.ts:65-81`) has two live production callers: `registry-livestock-sales.ts:571-572` (applied at `:704-710`) and `markets.ts:1112-1115` (via `deliveryAcceptance.priceMultiplier`). Premium and penalty reach real `cash`/`receivables` postings (`registry-livestock-sales.ts:843-896`, `markets.ts:1146-1162`).
- `DELIVERY_WELFARE_FLOOR = WELFARE_MINIMUM_STANDARD` (`livestock-processing.ts:124`) and `processorDeliveryAcceptance` uses the single canonical welfare curve at `:566-570`; `send_to_processing` calls it at `markets.ts:1084-1096` and returns `DELIVERY_REJECTED` before any posting (`:1097-1111`).
- `sellLivestockProduct` rejects caller prices via `PRODUCT_PRICE_ARGS` (`registry-livestock-sales.ts:132-142,214-227`) and `sell_spot` rejects them too (`markets-tool-sell-spot.ts:132-144`). `processorPickupFromSale` is now live at `src/farmbench/tools/livestock/registry-livestock-sales.ts:55,817-827`, booking a real `processing` receivable collected by `market-system.ts`.
- `HerdObservation.welfare` is live (`observe.ts:232-237`; `observe-alerts.ts:1340-1367`); 4-phase/1460-tick clock and dual-basis scoring are intact. [[lat.md/simulation#Phase clock]]

## F-09 — Info — fixed-seed runtime probe unavailable (no result fabricated)

- **Evidence:** `./node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` exited 1 with `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/archive-run.ts"`; three `--seed 1` noop retries failed with EIO on `report.ts`/`verify-run.ts`. The shared brief documents the same 9p-mount failure mode. No live model provider was invoked.
- **Effect:** no seeded welfare cash delta or rejection transcript was observed; all findings are source- and artifact-verified.
- **Fix:** restore stable filesystem reads, re-run the seed-1 probe, and attach a transcript showing an above-65 sale out-cashing a below-50 sale and a sub-50 delivery being rejected. [[lat.md/validity#Publication gates]]

## Resolved since v1

- **v1 F-02 (main processing route skipped the acceptance gate):** `send_to_processing` now calls `processorDeliveryAcceptance` at `src/farmbench/tools/registry/markets.ts:1084-1111` with `herdWelfare().score` and rejects before booking.
- **v1 F-03 (duplicate floors and two penalty curves):** `DELIVERY_WELFARE_FLOOR = WELFARE_MINIMUM_STANDARD` at `src/farmbench/engine/livestock-processing.ts:124` and the inline premium replaced with `welfarePremiumMultiplier` at `:568` — one authoritative floor and curve.
- **v1 F-05 (no welfare in `buildObservation`):** `HerdObservation.welfare` at `src/farmbench/engine/observe.ts:232-237`, populated at `src/farmbench/engine/observe-alerts.ts:1340-1367`; residual threshold/hint gap is F-03.
- **v1 F-07 (`processorPickupFromSale` dead):** now imported and called at `src/farmbench/tools/livestock/registry-livestock-sales.ts:55,817-827`; residual health-vs-welfare issue is F-07 here.
- **v1 F-11 / doc drift:** `lat.md/validity-evidence.md:11` matches `docs/reference/scripted-year-baseline.json` (seed 1 unprofitable at −470,673).

## Recommended fix order

1. **F-01** — wire the canonical transport-welfare settlement and remove caller-controlled uplift; this is the highest-value live exploit.
2. **F-02, F-04** — make one authoritative welfare gate and report care→score feedback so the agent can plan.
3. **F-03, F-05** — publish thresholds/hints in observation and apply the band on auction/cull outlets with violations and standing effects.
4. **F-06, F-07** — attribute welfare cash in a seed-1 counterfactual and align the night pickup penalty with the derived score.
5. **F-09** — restore fixed-seed runtime and attach the rejection/premium transcript; F-08 needs no code change.
