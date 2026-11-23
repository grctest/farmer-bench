# Findings and fixes — egg-shell-quality farmer

Severity-ranked findings from a source-verified audit of the shell-quality / guide-premium egg sales loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`. One fixed-seed probe was attempted; it ran as the `noop_loop` driver (the predicted EIO did not reproduce) and exercised no egg sale, so valuation claims rest on caller chains, unit tests and `docs/reference/scripted-year-baseline.json`. No live model provider was used. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | `eggPremiumMultiplier` 1.12 is published read-only and has no production consumer; the guide's egg premium never reaches price. | 1, 4, 6 |
| F-02 | **High** | `RANGE_EGG_PREMIUM_PCT` 0.2 is consumed only by a test-only fixture; no settlement effect. | 5 |
| F-03 | Medium-High | Egg lots carry no grade, so the live `gradeMultiplier` call is neutral on eggs; no tool grades eggs. | 3 |
| F-04 | Medium-High | No pre-sale egg quote or positive shell observation; `buildObservation` has only a shell<80 alert and `get_market_prices` returns the wrong price source. | 1, 6 |
| F-05 | Medium | Shell price lever is off by default and costly/slow to activate; no `enablingTool` links the alert to `manage_poultry`. | 2, 7 |
| F-06 | Medium | Reference year is profitable but cannot attribute cash to shell quality; no broken-vs-intact or guide counterfactual is committed. | 7, 8 |
| F-07 | Info / Low | Seed-1 probe completed as `noop_loop` (predicted EIO not reproduced) but exercises no egg sale; no seeded valuation probe was run. | 8 |
| F-08 | Info (works) | Shell quality reaches egg cash and egg count, caller prices are rejected, and sales settle cash/reputation. | all |

---

## F-01 — High — housing guide egg premium never reaches price

- **Evidence:** `HOUSING_GUIDE_MATRIX.freerange.eggPremiumMultiplier = 1.12` (`src/farmbench/engine/housing.ts:147`) versus `1` for confinement (`:173,160,186,199,212`). Grep across `src/` finds the field only at its declaration (`:124`) and row values (`:147,160,173,186,199,212`); no production reader. The only comparison is `tests/unit/engine/housing.test.ts:48-49`. The live price is computed in `sellLivestockProduct` from certification, welfare, honey-gate and `productQualityMultiplier` only (`src/farmbench/tools/livestock/registry-livestock-sales.ts:551-557`), with no housing-kind lookup. `getHousingGuide()` (`:220-229`) merely returns rows through the read-only `get_herd_guide` tool (`src/farmbench/tools/registry/housing.ts:108-118`). A *different* matrix column does pay: `welfareHousingPoints` (`src/farmbench/engine/livestock-welfare.ts:98-107`) feeds `welfarePremiumMultiplier` (`:63-79`, cap `WELFARE_MAX_PREMIUM` 0.08 at `:24`), applied at `registry-livestock-sales.ts:438-453,554`. [[lat.md/community-welfare#Housing and pasture]]
- **Effect:** an agent that follows the guide and builds free-range housing expects +12% per dozen but gets at most +8% via the generic welfare premium (and that only if its score clears floor 65). The 1.12 value is notice-only; the guide misprices the strategy it advertises.
- **Fix:** in `sellLivestockProduct`, for `productId === 'eggs'`, resolve the selling herd's housing kind (`state.housings[herd.housingId]?.kind ?? (herd.housing === 'range' ? 'freerange' : 'confinement')`) and multiply `baseRevenueCents` by `HOUSING_GUIDE_MATRIX[kind].eggPremiumMultiplier` at `src/farmbench/tools/livestock/registry-livestock-sales.ts:551-557`; echo the applied factor near `:699-701` and in `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:259-260`). Add a seeded free-range-vs-confined cash assertion.

## F-02 — High — range egg premium lives only in a test-only fixture

- **Evidence:** `RANGE_EGG_PREMIUM_PCT = 0.2` (`src/farmbench/engine/grazing.ts:99`) has exactly one use, at `:914` inside `runHousingPairFixture` (`:796-937`). That fixture's legs are hardcoded `'H-RANGE-60'` / `'H-HOUSE-60'` (`:907-926`), and its `eggRevenueCents` / `navContributionCents` (`:881,885-904`) are computed but never posted. The only callers are `tests/unit/engine/housing-grazing.test.ts:28,313,366,524`. No dispatcher route, engine tick, tool or driver imports it. [[lat.md/livestock-systems#Housing and grazing]]
- **Effect:** the 20% free-range egg premium is a published number with zero settlement effect; cash, receivables, NAV and buyer standing are unchanged by it. An agent cannot use the public tool surface to realise it.
- **Fix:** move `runHousingPairFixture` and its constants into a test fixture module, or wire the premium into `sellLivestockProduct` at `:551-557` with the same gates as other multipliers, echo `rangeEggPremiumApplied` in result data, and add a seeded integration test asserting the cash delta equals the published premium.

## F-03 — Medium-High — egg lots carry no grade, so `gradeMultiplier` is a no-op on eggs

- **Evidence:** `gradeMultiplier` is defined at `src/farmbench/engine/market-sale-paths.ts:217-221` with `GRADE_MULTIPLIERS` (`:199-214`) and is genuinely called on lots at `src/farmbench/tools/livestock/registry-livestock-sales.ts:231-245`, folded in at `:246-254`. But `collect` books egg inventory with no `grade`/`qualityGrade` field (`src/farmbench/tools/livestock/registry-livestock.ts:828-835`), so `gradeMultiplier(null)` returns 1. No tool in `src/` writes an egg grade; the only egg-grade string is the fixture's synthetic `'free-range grade A (premium)'` (`src/farmbench/engine/grazing.ts:771,838,899`). [[lat.md/enterprise-economics#Chains and sale paths]]
- **Effect:** the shell "grade" the persona expects to be consumed is only the `eggShellQualityMultiplier` term; the named grade path is inert for eggs and there is no grading tool for the agent to call.
- **Fix:** write a shell-derived grade onto the egg lot in `collect` (`registry-livestock.ts:828-835`), add egg bands to `GRADE_MULTIPLIERS` (`market-sale-paths.ts:199-214`), and choose one source of truth (lot grade or direct shell multiplier) to avoid double-discounting at `registry-livestock-sales.ts:246-254`.

## F-04 — Medium-High — orientation cannot see egg terms or a positive shell value

- **Evidence:** `buildObservation` merges `poultryAlerts` (`src/farmbench/engine/observe.ts:958`) but has no poultry/shell view in its alert assembly (`:930-969`); the shell alert fires only when `shellQualityPct < 80` (`src/farmbench/engine/poultry.ts:491-497`), so 82% shells (which still pay 0.82) are invisible. `get_market_prices` returns `state.market` (`src/farmbench/tools/registry/observe.ts:743-752`), while egg price comes from catalog `base_price.amount_cents` (`registry-livestock-sales.ts:551-557`). `HerdCareObservation` has `housingHeadroom` but no housing `kind` (`observe.ts:823-855`). [[lat.md/tools#Observations]]
- **Effect:** the agent cannot check shell quality and egg terms *before* marketing, and cannot tell that the guide premium it reads is not applied; it must sell to discover the quote (`:691`).
- **Fix:** add a poultry/shell view and an egg-sale-terms read to `buildObservation` with the applied multipliers; add `housingKind` to `HerdCareObservation`; lower the shell alert threshold to the first losing cent and add `enablingTool: 'manage_poultry'`.

## F-05 — Medium — shell lever is off by default and slow to activate

- **Evidence:** `eggShellQualityMultiplier` returns 1 when no laying batch exists (`src/farmbench/tools/livestock/registry-livestock-sales.ts:128-137`); the standard layer herd uses flat `productionEstimate = head * 0.85` (`src/farmbench/engine/livestock.ts:299-302`). Reaching a shell-differentiated egg requires `manage_poultry register` + 21-day incubation + 126-day rearing (`src/farmbench/engine/poultry.ts:21-22`), then a 2500-cent forced molt (−6 shells, `:34,324-359`) with 45-day recovery (`:24,424-435`).
- **Effect:** the headline mechanic is unreachable for an agent that does not discover the optional poultry seam; even one that does pays a fixed cost and waits ~147 days before a broken-vs-intact comparison is possible. The shell alert carries no `enablingTool` hint (`poultry.ts:491-497`). [[lat.md/livestock#Poultry lifecycle and hatchery]]
- **Fix:** publish `manage_poultry status` values in `buildObservation` with an enabling hint, and add a cheaper shell-damage action or seeded shell event so a same-season counterfactual is practical.

## F-06 — Medium — profitable reference year cannot prove the valuation claim

- **Evidence:** `docs/reference/scripted-year-baseline.json:16-44` is profitable on all three seeds (seed 1 profitCents 435967) but its egg sale uses the opening layer herd with no `poultryCycle` (`src/farmbench/runner/scripted.ts:618-630`), hence multiplier 1 (`registry-livestock-sales.ts:137`). No committed field records an egg shell multiplier, grade, guide premium or range premium. Calibration bands and metamorphic relations (`src/farmbench/validity/calibration.ts`, `src/farmbench/validity/metamorphic.ts`; [[lat.md/validity#Exploits, metamorphic, and counterfactual]]) have no egg-shell case.
- **Effect:** NAV proves eggs sell and the year can profit, but cannot attribute any of it to shell quality or guide compliance — exactly the persona's question.
- **Fix:** add broken-vs-intact and guide-compliance counterfactual arms to `scripts/check-reference-year.ts` / the reference JSON, plus an egg-shell calibration band and a metamorphic "lower shell never raises egg cash" relation. [[lat.md/validity-evidence#Baselines]]

## F-07 — Info / Low — seed-1 probe ran as noop; no valuation evidence (predicted EIO not reproduced)

- **Evidence:** the brief predicted `EIO reading .../src/farmbench/core/rng.ts`; in this session `bun run farmbench run --seed 1` completed with `tool:"noop_loop"`, `steps:1460`, `navCents:20052656`, `finalHash:21cf24d5…`, exit 0. `noop_loop` issues no `sell_product` call, so it validates clock/CLI plumbing only. Per the one-probe budget no second seeded valuation probe was run.
- **Effect:** no runtime confirmation of shell-to-cash transmission or caller-price rejection was obtained; those conclusions are source- and unit-test-based. No result was fabricated.
- **Fix:** when the environment permits, run a seeded `createRun → createSession → invokeTool` probe that registers a poultry cycle and sells eggs under both shell arms; record the actual cash delta and rejected-price code as committed evidence.

## F-08 — Info (verified working, no fix required)

- `eggShellQualityMultiplier` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:128-145`) is consumed at `:229-230,246-254,551-557` and echoed at `:699-701`; unit-tested at `tests/unit/engine/agent-readiness-wave-g.test.ts:111-117`.
- Shell quality also scales egg volume through `layerLayMultiplier` / `layerProductionFactor` (`src/farmbench/engine/poultry.ts:361-386`; `src/farmbench/engine/livestock-tick.ts:793-796,906-914`).
- Caller prices are rejected by `PRODUCT_PRICE_ARGS` (`registry-livestock-sales.ts:100-110,156-168`); the engine-derived catalog quote with multipliers is the only price that posts.
- `sell_product` (`src/farmbench/tools/registry/markets.ts:1033,1119`) and `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:378`) route to that handler; egg lots are decremented by id (`:612-641`).
- Settlement posts cash/inventory/livestock_sales ledger entries and recomputes `finance.cashCents` (`registry-livestock-sales.ts:643-679`); reputation is updated and residue rejection docks buyer standing / fines cash (`:282-347,673-685`). [[lat.md/community-welfare#Counterparty reputation]]
- Four-phase 1460-tick clock (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`) and the profitable seed-1 reference year (`docs/reference/scripted-year-baseline.json:16-24`). [[lat.md/simulation#Phase clock]]

## Recommended fix order

1. **F-01, F-02** — make `eggPremiumMultiplier` and `RANGE_EGG_PREMIUM_PCT` (or their replacements) reach `baseRevenueCents` in `sellLivestockProduct`; otherwise the persona's core strategy is cosmetic.
2. **F-03** — carry a shell-derived grade onto egg lots so the already-live `gradeMultiplier` is meaningful and there is one price source of truth.
3. **F-04** — expose shell quality, housing tier and the applied quote before sale so the agent can verify the premium it is pursuing.
4. **F-05** — make a shell-quality deficit cheap and quick enough to be reachable in one 365-day season, with `enablingTool` hints.
5. **F-06, F-07** — commit broken-vs-intact and guide-compliance counterfactuals plus a seeded dispatcher valuation probe; keep caller-price rejection intact.
