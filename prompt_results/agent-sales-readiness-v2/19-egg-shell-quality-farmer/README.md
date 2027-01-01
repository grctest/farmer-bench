# Prompt: The egg-shell-quality farmer

Sales/valuation audit of `prompts/sales-prompts/19-egg-shell-quality-farmer.md` against the current tree. Re-derived 2026-12-29 with source tracing and fixed-seed (`seed 1`) dispatcher probes.

## Verdict (post-implementation, 2026-12-30)

**Working end-to-end — every finding in `findings-and-fixes.md` is implemented and verified.**

- **Shell-quality payoff is reachable in-season:** `nextLayerShellQualityPct` now decays from live health/feed sufficiency (a healthy full-fed flock holds 100, a health-collapsed flock falls below 80), so the B-grade band and the `<80` shell alert are reachable without forced molts. Regression: `tests/unit/egg-sales-readiness-v2.test.ts` F-02.
- **Grade is discounted once:** the duplicate `eggLotShellMultiplier` was removed; the canonical `GRADE_DISCOUNTS` table applies B 0.9 / C 0.72 once while the continuous shell multiplier scales with the flock mean. Regression: F-08.
- **Housing guide is live and honest:** the tick reads `HOUSING_GUIDE_MATRIX` feed/health/predation/disease rows; `eggHousingPremiumMultiplier` reads the herd's own housing kind (pasture 1.0, freerange 1.12); the dead `RANGE_EGG_PREMIUM_PCT` / `RANGE_FEED_UPLIFT` constants were removed and the pair fixture now reads the matrix. Regressions: F-05/F-06/F-07.
- **`create_housing {predatorProofed:true}` protects the flock:** the tool's input schema now exposes its handler args, and `move_herd` copies the flag onto the herd (the fox gate reads it). Regression: F-03.
- **Egg sale terms are observable:** `sales.saleableLots` prioritises egg lots, quotes catalog base × shell × housing × welfare per dozen, sets `enablingTool: 'sell_product'`, and previews spot friction; `eggLay` now publishes `shellQualityPct`, `grade`, `expectedPriceCentsPerDozen`, `predatorProofed` and a floor-egg risk warning; processor pickups appear in `sales.scheduledPickups`. Regressions: F-04/F-09/F-11.
- **Quarantined lots return a registered refusal:** `LOT_QUARANTINED` and `FEED_SAFETY_HOLD` are registered result codes and the refusal names `dispose_contaminated_eggs` (or the feed-safety tool) instead of tripping a harness fault. Regression: F-01.
- **Reputation follows the buyer:** spot sales move the elevator standing and only processor-channel sales move processor standing. Regression: F-10.

See the appended "Implementation status" in [findings-and-fixes.md](findings-and-fixes.md) and the refreshed [verification.md](verification.md).

### Original audit verdict (superseded, 2026-12-29)

**Partially working — the shell-quality and guide-premium money flow is live at the public sale tool, but the documented shell-grade payoff is effectively unreachable in a 365-day season, the range flock dies without an obscure herd-level `predatorProofed` flag, and the observation hides/misquotes egg sale terms.**

- **What works (runtime-probed, seed 1):** `eggShellQualityMultiplier` and `eggHousingPremiumMultiplier` both feed `settlementStageMultiplier` in `sellLivestockProduct`; `sell_product` rejects caller prices, ignores caller grade claims, consumes the persisted lot grade through the canonical grade table, books processor sales to `receivables`, and moves processor standing. An intact egg lot (78 eggs) settled 2,165 c; a B-grade / shell-70 lot settled 1,169 c (0.540×); a C-grade / shell-60 lot settled 778 c (0.359×). A same-flock range leg settled `eggHousingPremium: 1.12` against `1` for confinement.
- **What is unreachable / broken for an AI agent:** (1) `shellQualityPct` only ever leaves 100 via `startForcedMolt` (−6, then +4 after 45 days; no ageing/feed decay), so the documented `<80` B-grade band needs ~9 forced molts and is only reached on day ~361 after spending ~22,500 c and 9×45 days of 15 % lay — effectively unreachable; (2) `RANGE_EGG_PREMIUM_PCT` has no production caller (test fixture only); (3) `HOUSING_GUIDE_MATRIX` advertises a 1.08× free-range feed uplift that never reaches the tick, and `create_housing {predatorProofed:true}` is inert — the live fox gate reads `herd.predatorProofed` set only by `manage_livestock action=microclimate`; (4) a `pasture` house is advertised at 1.0× but settles `1.12×`; (5) `sales.saleableLots` caps at 4 id-sorted lots so the egg lot never appears, quotes every unsupported product at 1 c, and names `sell_spot`; (6) an uncollected-egg `contaminated` lot returns the unregistered `LOT_QUARANTINED` code and surfaces as a `HARNESS_ERROR`.

## Fixed-seed probe evidence (seed 1)

| Probe | Outcome |
|---|---|
| Range vs confinement sale (same seed/day) | range: 72 eggs, revenue 2,273 c, `eggHousingPremium 1.12`, welfare ×1.057; confinement: 78 eggs, revenue 2,165 c, `eggHousingPremium 1`, welfare ×1.041 |
| Shell/grade sale (synthetic lot, 78 eggs) | shell 100 + A → 2,165 c; shell 70 + B → 1,169 c (×0.540, shellMult 0.6, gradeDiscount 0.9); shell 60 + C → 778 c (×0.359, shellMult 0.5, gradeDiscount 0.72) |
| Caller price | `sell_product {priceCents:99999}` → `INVALID_SALE` ("product price is catalog-controlled") |
| Caller grade attestation | B lot + `{grade:'free-range A'}` → OK, still 1,169 c, `eggShellQualityMultiplier 0.6`, `ignoredCallerArgs:["grade"]` |
| Processor channel | `channel:'processor'` → OK, revenue 2,165 c booked to `receivables`, `scheduledId PROC-0-3-1`, pickup day 17; processor standing 50 → 51 |
| Housing matrix | freerange `eggPremiumMultiplier 1.12`, pasture 1, confinement 1; `RANGE_EGG_PREMIUM_PCT = 0.1200000000000001` |
| Pasture house | paid `eggHousingPremiumMultiplier` 1.12 while advertised `eggPremiumMultiplierFor('pasture')` 1 |
| 10-day range season | 9 sales / 9,871 c in 10 days (first sale day 2) |
| 365-day free-range season | flock 60 → 0 by day 120 (30 sales, 27,052 c, then no eggs); run went bankrupt on day 358 (cash −316,674 c, NAV 6,653,141 c from 22,137,700 c) |
| Observation before sale | `sales.saleableLots` shows 1 lot (diesel, base 0, quote 1, `sell_spot`); egg lot hidden and unquoted; `eggLay.eggPremiumMultiplier` visible on the herd |
| Uncollected 3-day eggs | lot graded `contaminated` + quarantined; `sell_product` → `HARNESS_ERROR` "returned unregistered result code LOT_QUARANTINED" |
| Chore path | `perform_species_chore collect_eggs` → OK, mints saleable `EGG-CHORE-…` lot (48 eggs) and sells; description still claims "counting only, no saleable lot" |

## Report contents

- [01-orientation.md](01-orientation.md) — observation of shell quality, housing tier, and egg sale terms before marketing
- [02-shell-quality.md](02-shell-quality.md) — `eggShellQualityMultiplier` and where shell quality can actually move
- [03-grade-multiplier.md](03-grade-multiplier.md) — egg lot grade through the canonical grade table
- [04-housing-guide.md](04-housing-guide.md) — `HOUSING_GUIDE_MATRIX` / `eggPremiumMultiplierFor` and guide compliance
- [05-range-premium.md](05-range-premium.md) — `RANGE_EGG_PREMIUM_PCT` callers and the dead constant
- [06-public-sale.md](06-public-sale.md) — `sell_product` / `sellLivestockProduct` engine quote and refusal paths
- [07-quality-payoff.md](07-quality-payoff.md) — broken vs intact shell revenue gap under seed 1
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md) — 365-day evidence: cash, receivables, NAV, standing
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [verification.md](verification.md) — anchor table, probe outputs, and method

## Method

- Docs read: `lat.md/livestock.md`, `lat.md/community-welfare.md#Housing and pasture`, `lat.md/enterprise-economics.md`, `README.md`.
- Evidence classes: `source-verified` (file/symbol + live-caller chain) and `runtime-probed` (fixed-seed dispatcher, `seed 1`).
- Probe scripts live in `probes/` beside this report; each is run from the repo root with `bun`.
- Probe convenience: `session.roundsUsed`, `failureCounts`, `lockedCalls` and `idempotency` are cleared between phases so round budgets and duplicate-call locks do not mask behaviour (idempotency keys are `native:<roundsUsed>:<digest>`, so reusing the same call at the same round otherwise returns the cached envelope).
