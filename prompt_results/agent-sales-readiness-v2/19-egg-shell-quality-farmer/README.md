# The egg-shell-quality farmer — agentic readiness audit (v2)

This folder re-audits FarmBench under one narrow sales lens: **shell quality scales egg revenue while a guide-matrix premium may never reach price**. The persona manages housing/ranging, checks shell quality before marketing eggs, and verifies that better shells and guide-compliant housing increase cash. Dairy, honey and crop sales are out of scope. Findings were re-derived from current source, not copied from `agent-sales-readiness/19-...`.

## Scope and method

- Grounded in root `README.md` and non-test `lat.md` topics: [[lat.md/livestock#Poultry lifecycle and hatchery]], [[lat.md/livestock-systems#Welfare and husbandry]], [[lat.md/community-welfare#Housing and pasture]], [[lat.md/enterprise-economics#Chains and sale paths]], [[lat.md/tool-catalog#Observation and memory]], [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/validity]], [[lat.md/validity-evidence#Baselines]], [[lat.md/events-markets#Markets and prices]], [[lat.md/catalog-domains]], [[lat.md/agent-readiness]], [[lat.md/simulation]]. No `lat.md/tests/**`, `lat.md/.cache/**`, `plans/**` or `deferred/**` file was read.
- Traced every section-4 symbol with verified line numbers: `eggShellQualityMultiplier` (`tools/livestock/registry-livestock-sales.ts:170`), `gradeMultiplier` (`engine/market-sale-paths.ts:220`), `HOUSING_GUIDE_MATRIX` (`engine/housing.ts:168`) / `eggPremiumMultiplier` (`:124,176`), `RANGE_EGG_PREMIUM_PCT` (`engine/grazing.ts:99`), plus `runHousingPairFixture` (`grazing.ts:802`), `sellLivestockProduct` (`registry-livestock-sales.ts:190`) and the `manage_poultry` registry. No live model provider was invoked.
- Probe limitation: `bun` is not installed here (`bun run ...` → exit 127) and the mount intermittently returns `Input/output error`. No fixed-seed run was executed and no result fabricated; evidence is source + committed artifact. Recorded as F-07.

## Verdict

**Partially ready.** The shell-quality lever is genuinely live: `eggShellQualityMultiplier` (`registry-livestock-sales.ts:170-187`) reads persisted laying-batch `shellQualityPct`, multiplies egg base revenue at `:322,336,704-709`, and caller prices are rejected (`:133-142`). **The single most important gap is that both guide premiums are inert:** `eggPremiumMultiplier: 1.12` in `HOUSING_GUIDE_MATRIX` (`housing.ts:124,176`) has no production reader, and `RANGE_EGG_PREMIUM_PCT: 0.2` (`grazing.ts:99`) is consumed only by `runHousingPairFixture` (`grazing.ts:920`) whose only callers are tests. Guide-compliant housing therefore cannot raise the egg check.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | No shell/housing-tier quote in observation; shell quality is in a domain status tool only. |
| 2. Shell quality | [stage-2-shell-quality.md](stage-2-shell-quality.md) | `eggShellQualityMultiplier` reaches cash; lever is off until a poultry cycle is registered. |
| 3. Grade multiplier | [stage-3-grade-multiplier.md](stage-3-grade-multiplier.md) | `gradeMultiplier` is live on egg lots, but minted lots are graded `A` (neutral) regardless of shell. |
| 4. Housing guide | [stage-4-housing-guide.md](stage-4-housing-guide.md) | `eggPremiumMultiplier` is published read-only with no production consumer. |
| 5. Range premium | [stage-5-range-premium.md](stage-5-range-premium.md) | `RANGE_EGG_PREMIUM_PCT` lives only in a test-only fixture. |
| 6. Public sale | [stage-6-public-sale.md](stage-6-public-sale.md) | `sell_product eggs` reaches `sellLivestockProduct`; caller prices rejected and cash/reputation posted. |
| 7. Quality payoff | [stage-7-quality-payoff.md](stage-7-quality-payoff.md) | Code has a shell gap; no broken-vs-intact counterfactual and probe unavailable. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Cash/NAV settlement is real; shell contribution unproven and seed 1 unprofitable. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-09 with verified file/symbol fixes and fix order. |

## Cross-cutting facts

- `eggShellQualityMultiplier` (`registry-livestock-sales.ts:170-187`) computes a bird-weighted `shellQualityPct/100` from laying batches in `herd.poultryCycle.batches` (default 96), clamped to [0.5, 1]. Its one production caller is `:322` (`productId === 'eggs'`), feeding `productQualityMultiplier` at `:336` and `baseRevenueCents` at `:704-709`.
- `gradeMultiplier` (`market-sale-paths.ts:220-223`) derives from `GRADE_MULTIPLIERS`, itself generated from `GRADE_DISCOUNTS` (`:22-37,205-217`); `A = 0` discount → multiplier 1. Production callers: `registry-livestock-sales.ts:161,164,327` and `registry-livestock-bees-storage.ts:70,75` (honey lots).
- Egg lots are minted only by `applyAutomationEffect` (`automation-effects.ts:445`, `case 'egg_collector'` at `:454`, lot at `:180-184`) with `grade: 'A'`; the nightly caller is `runNightAutomations` (`automation.ts:127`) wired at `scheduler/index.ts:1273`. The manual `collect_eggs` species chore (`species-husbandry.ts:196`) increments `eggsCollectedDozens` but mints no saleable lot. [[lat.md/livestock-systems#Species-specific husbandry]]
- `buy_automation` (`tools/registry/operations.ts:615`) gates the egg collector at `minScale: 200` head and `capitalCents: 3_200_000` (`automation-assets.ts:122-130`); `manage_poultry` (`tools/registry/poultry.ts`) registers the cycle and publishes `shellQualityPct` at `:128`.
- `HOUSING_GUIDE_MATRIX` (`housing.ts:168-264`) publishes `eggPremiumMultiplier: 1.12` for `freerange` (`:176`) and 1 for all other kinds; field declared at `:124`. Its production callers are `housingFacilityDefaults` (`:154`) and `getHousingGuide` (`:268`) → `invokeHerdGuide` (`tools/registry/housing.ts:109-118`) and `foundation.ts:226`. No *price* path reads `eggPremiumMultiplier` (F-01). [[lat.md/community-welfare#Housing and pasture]]
- `RANGE_EGG_PREMIUM_PCT = 0.2` (`grazing.ts:99`) is used only at `grazing.ts:920` inside `runHousingPairFixture` (`:802`); callers are `tests/unit/engine/housing-grazing.test.ts:313,366` (F-02).
- `sellLivestockProduct` rejects price-like args (`PRODUCT_PRICE_ARGS`, `registry-livestock-sales.ts:133-142,215-227`), ignores quality/standing caller args (`:199-213`), applies shell multiplier (`:322,336,704-709`), posts `cash`/`receivables` + `inventory`/`livestock_sales` entries (`:827-867`) and calls `recordSaleReputation(...,'processor',...)` at `:877`. [[lat.md/enterprise-economics#Chains and sale paths]]
- Observation: no shell/housing/egg-quote slice in `buildObservation` (`observe.ts:1179`); `poultryAlerts` is folded in at `observe-views.ts:1779`, and `poultry.ts:534-538` has a shell<80 alert with no enabling tool. [[lat.md/tool-catalog#Observation and memory]]
- Four phases × 365 = 1460 ticks (`clock.ts:20`, `calendar.ts:30`); canonical tick order `tick.ts:26`, `systems.ts:157`. [[lat.md/simulation#Phase clock]]
- Committed artifact `docs/reference/scripted-year-baseline.json`: seed 1 −470,673¢ (unprofitable), seeds 2/3 +883,993¢/+1,511,275¢; no egg-sale scenario; prose in `README.md:3` / `lat.md/validity-evidence.md:11` quotes different figures. [[lat.md/validity-evidence#Baselines]]
