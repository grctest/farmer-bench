# Stage 5 — Quality multiplier

The agent's grade work must reach a settled price through a live caller, not just a reported field. **Works, with caveats.** `honeyQualityMultiplier` has exactly one production caller — the live `sellLivestockProduct` handler — and its value is multiplied into `baseRevenueCents`, which becomes a balanced cash ledger posting. The caveats are that it reads a duplicated grade table, prices a whole sale by the worst colony in the apiary, and is multiplied a second time by the lot's own grade.

## What works

- `honeyQualityMultiplier(state)` (`src/farmbench/tools/livestock/registry-livestock-sales.ts#honeyQualityMultiplier:113-125`) reads each colony's persisted `honeyGrade`, falling back to `honeyGrade({moisturePct, floralPurityPct, residueViolation})` when absent (`:114-122`), and returns the minimum `gradeMultiplier` across colonies (`:124`). [[lat.md/livestock#Apiary]]
- One live caller: `sellLivestockProduct` computes `apiaryHoneyMultiplier = productId === 'honey_extracted' ? honeyQualityMultiplier(state) : null` (`registry-livestock-sales.ts:227-228`). This is not a dead helper.
- The value is economically live: `productQualityMultiplier = clamp(apiaryHoneyMultiplier × lotQualityMultiplier × shellQualityMultiplier)` (`:246-254`) multiplies catalog base price (`:551-557`), and the resulting `revenueCents` becomes a `cash` debit / `livestock_sales` credit with `finance.cashCents` recomputed from the ledger (`:604-610,643-686`). A sale payload reports `honeyGradeMultiplier` (`:696-698`), and a readiness test asserts it is numeric (`tests/unit/engine/agent-readiness-wave-g.test.ts:441-442`). [[lat.md/enterprise-economics#Chains and sale paths]]
- `gradeMultiplier` is bounded and safe (`src/farmbench/engine/market-sale-paths.ts#gradeMultiplier:217-221`), and its `GRADE_MULTIPLIERS` table includes all four honey grades (`:199-214`), so an ungraded apiary falls back to neutral 1 rather than zero.

## What is broken or missing for an AI agent

- **Double application.** The same grade is applied once from the apiary colonies (`:227-228`) and again from the inventory lot written at harvest (`registry-apiary-harvest.ts:265` → `registry-livestock-sales.ts:231-245`). For `B` the cash multiplier is 0.81, for `C` 0.5184, and for `processing` the clamp floors it at 0.25 (`:246-253`) — none matches the advertised 0.9 / 0.72 / 0.4. [[lat.md/events-markets#Markets and prices]]
- **Worst-of-all-colonies pricing.** `Math.min(...multipliers)` (`:124`) has no filter on `colony.honeyKg > 0`, rental/pollination reservation, or which colony produced the lot. A single rank colony with a stale `processing` grade reprices every honey sale downward; improving one hive cannot improve a lot unless every colony's grade improves. [[lat.md/livestock#Apiary]]
- **Wrong source table.** The helper uses `gradeMultiplier(grade)` (`market-sale-paths.ts:199-221`) rather than the `priceMultiplier` returned by the `honeyGrade` call it makes at `:117-121`. `HoneyQuality.priceMultiplier` (`apiary-quality.ts:40,86`) has no production reader; NAV uses a third table (`scoring.ts:191-197`). See stage 2 and F-04.
- **No caller-level counterfactual.** The only assertions are that `honeyGradeMultiplier` is a number (`tests/unit/engine/agent-readiness-wave-g.test.ts:441-442`) and that raw `honeyGrade.priceMultiplier` decreases with poor grade (`tests/unit/engine/apiary-depth-e.test.ts:38-42`); no test compares cash for an A-grade versus C-grade sale through `sell_product`.

## How to fix

1. Choose one grade source for a sale — prefer the lot's persisted `grade` (written at `registry-apiary-harvest.ts:265`) and drop the apiary-wide `honeyQualityMultiplier` term from `productQualityMultiplier` (`registry-livestock-sales.ts:246-254`); keep `honeyGradeMultiplier` in result data as a diagnostic if desired.
2. If apiary state must stay in the price, restrict it to colonies that produced the lot and replace `Math.min` with a quantity-weighted aggregate (`:113-125`).
3. Route `honeyGrade` consumers through the single `GRADE_MULTIPLIERS` export (`market-sale-paths.ts:199-214`), and add a seeded dispatcher test that sells identical honey lots graded A and C and asserts `revenueCents` ratio ≈0.72.

## Evidence

Source-verified call chain: `registry-livestock-sales.ts#honeyQualityMultiplier:113-125` → `:227-228` → `:246-254` → `:551-557` → `:643-686`; `market-sale-paths.ts:199-221`; `apiary-quality.ts:40,45-89`; `registry-apiary-harvest.ts:257-266`; `scoring.ts:191-197`; `tests/unit/engine/agent-readiness-wave-g.test.ts:441-442`; `tests/unit/engine/apiary-depth-e.test.ts:38-42`. The `--seed 1` probe did not reach a sale (F-10).
