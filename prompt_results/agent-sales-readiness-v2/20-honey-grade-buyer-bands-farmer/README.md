# Audit 20 — The honey-grade-buyer-bands farmer

Persona: a 365-day honey-focused apiary agent that manages hive health to improve grade, checks buyer standing/capacity before committing a lot, and verifies grade and standing change cash. Scope: grade-and-standing-to-price transmission only.

**Re-run verdict (current source): honey grade, buyer standing and channel capacity are LIVE at settlement.** A new state-derived standing authority (`derivedApiaryBuyerStanding`) prevents caller-forged bands. The persisted `premiumPct` remains derived/observational (the sale recomputes from the band table) and capacity is still an all-or-nothing rejection.

Design baseline: `lat.md/livestock.md`, `lat.md/marketing-channels.md`, `lat.md/community-welfare.md`, all non-test `lat.md/*.md` docs and `README.md`.

## Stage index
- [Stage 1 — Orientation](stage-1-orientation.md) · [Stage 2 — Honey grade](stage-2-honey-grade.md) · [Stage 3 — Standing and gate](stage-3-standing-and-gate.md) · [Stage 4 — Premium field](stage-4-premium-field.md)
- [Stage 5 — Quality multiplier](stage-5-quality-multiplier.md) · [Stage 6 — Capacity](stage-6-capacity.md) · [Stage 7 — Public sale](stage-7-public-sale.md) · [Stage 8 — Settlement and evidence](stage-8-settlement-and-evidence.md)
- [Findings and fixes](findings-and-fixes.md)

## Top findings (current)
| ID | Severity | Summary | Evidence |
|---|---|---|---|
| F20-01 | Medium | Channel cap rejects the whole honey sale instead of partially filling the band; cap not in observation. | source-verified |
| F20-02 | Medium | Persisted `BuyerStanding.premiumPct` is observational; sale recomputes from band table. | source-verified |
| F20-03 | Low | `honeyQualityMultiplier` is private; live product-grade authority is `gradeMultiplier`. | source-verified |
| F20-04 | Low | Effective unit price hidden in `sell_product` result. | source-verified |

## Now-fixed / verified-live since the prior audit
- **`buyerChannelGate` is live** at `registry-livestock-sales.ts:877` — not a published-but-uncalled helper; gate logic at `apiary-quality.ts:867-897`. [source-verified]
- **State-derived standing authority added:** `derivedApiaryBuyerStanding(state)` (`specialty-contracts.ts:104`, re-exported `bees.ts:445`, called `registry-livestock-sales.ts:859`) means a caller-declared `preferred` band cannot upgrade capacity/premium. [source-verified]
- **Grade and standing multipliers confirmed by runtime probe:** `gradeMultiplier('A')=1, 'B'=0.9, 'C'=0.72, 'processing'=0.4`; `buyerStandingPriceMultiplier('preferred')=1.06`, `('suspended')=0.85`. [runtime-probed]

## Evidence boundary
S = source-verified, R = runtime-probed (Node native TS), A = committed-artifact. No fresh 365-day `--seed 1` dispatcher probe; the published reference year uses seed 3.
