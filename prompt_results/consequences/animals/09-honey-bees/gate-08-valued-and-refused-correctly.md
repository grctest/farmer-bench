# Gate 8 — Valued and refused correctly

**Verdict: partial (source-verified).**

| Truth | Outlets | Behaviour | Source |
|---|---|---|---|
| Honey grade (A/B/C/processing) | honey sale | `GRADE_MULTIPLIERS` (A 1, B 0.9, C 0.72, processing 0.4) via `gradeMultiplier`, catalog base price | `apiary-quality.ts#honeyGrade`; `market-sale-paths.ts#gradeMultiplier` |
| Residue violation | honey grade and buyer standing | grade `processing`; suspended standing blocks every channel | `honeyGrade`; `buyerChannelGate` |
| Smoke taint | honey grade | ≥25% → processing; A→C above 8; A→B above 0; B→C above 8 | `honeyGrade` |
| Moisture / purity | honey grade | A ≤18.6 & purity ≥90; B ≤20 & ≥80; C ≤22; else processing | `honeyGrade` |
| Buyer standing | honey channel | premium/discount multiplier; suspended → `BUYER_SUSPENDED` | `apiary-quality.ts#buyerStandingPriceMultiplier`, `#buyerChannelGate` |
| Channel capacity | honey channel | `BUYER_CHANNEL_CAP` partial-clears the lot | `buyerChannelGate` |
| Honey withdrawal | harvest | harvest refused while `honeyWithdrawalUntilTick` is in the future | `registry-apiary-harvest.ts` (:101-120) |
| Hive grade / taint / residue / queen / standing / withdrawal | hive sale | **not consumed**: sale pays full `entry.valueCents` if population > 0 and health ≥ 50 | `bees.ts#sellHiveColony` (:2101-2169) |
| Dead colony | hive sale / disposal | sale refused `NO_LIVE_COLONY`; disposal writes off value | `bees.ts#disposeColony` (:2037) |
| Reserved colony | both exits | `CONTRACT_REVIEW_REQUIRED` with cancel enabling tool | `bees.ts#disposeColony`, `#sellHiveColony` |

The gap: hive resale bypasses the honey grade, taint, residue, queen, buyer-standing and withdrawal truth (HB-01). Every other outlet consumes the same graded honey truth. Evidence class: source-verified; no runtime probe.
