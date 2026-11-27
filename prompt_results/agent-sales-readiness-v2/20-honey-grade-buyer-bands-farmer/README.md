# Audit 20 — The honey-grade-buyer-bands farmer

Persona: fixed-seed (`--seed 1`) 365-day honey-focused apiary agent. It manages hive health to improve grade, checks buyer standing/capacity before committing, and verifies grade and standing change cash. Scope: grade-and-standing-to-price transmission only.

**Verdict: honey grade, buyer standing and channel capacity are LIVE at settlement.** The suspected cosmetic premium field is nuanced: `BuyerStanding.premiumPct` is read by the price multiplier, but the sale recomputes the band premium from the canonical table rather than reading the persisted hive field, and capacity is enforced as an all-or-nothing rejection.

Design baseline: `lat.md/livestock.md#Apiary`, `lat.md/marketing-channels.md`, `lat.md/community-welfare.md`, all non-test `lat.md/*.md` docs and `README.md`.

## Stage index
- [Stage 1 — Orientation](stage-1-orientation.md) · [Stage 2 — Honey grade](stage-2-honey-grade.md) · [Stage 3 — Standing and gate](stage-3-standing-and-gate.md) · [Stage 4 — Premium field](stage-4-premium-field.md)
- [Stage 5 — Quality multiplier](stage-5-quality-multiplier.md) · [Stage 6 — Capacity](stage-6-capacity.md) · [Stage 7 — Public sale](stage-7-public-sale.md) · [Stage 8 — Settlement and evidence](stage-8-settlement-and-evidence.md)
- [Findings and fixes](findings-and-fixes.md)

## Top findings
| ID | Severity | Summary |
|---|---|---|
| F20-01 | Medium | Channel cap rejects the whole honey sale instead of partially filling the band. |
| F20-02 | Medium | Persisted `premiumPct` on hive standing is observational; sale recomputes from band table. |
| F20-03 | Low | `honeyQualityMultiplier` is private; live grade authority is `gradeMultiplier` on lots. |
| F20-04 | Low | `buyerChannelGate` is live (not dead) at `registry-livestock-sales.ts:877`. |

