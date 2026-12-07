# Stage 5 — Spoilage

Question: does a cold-chain break reduce saleable volume and money through `milkSpoilageShare`?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Spoilage share | `dairy-operations.ts#milkSpoilageShare` (579-595) | 0 when tank ≤4 C or no uncollected hours; else warmth × hours/12 clamped 0-1. |
| Tank dump share | `dairy-operations.ts#tankDumpShare` used at `registry-livestock-sales.ts:1122-1131` | Partial dump cuts revenue; full dump returns `COOLER_FAILURE`. | source-verified |
| Applied | `registry-livestock-sales.ts:1148-1152` | `revenueCents *= (1 - milkSpoilageShareApplied)`. | source-verified |
| Hours basis | `registry-livestock-sales.ts:1132-1151` | Hours = days since the latest herd `lastMilkDay` × 24. | source-verified |
| Notice | `dairy-operations.ts#tankDumpNotice` (560-576) | `WARM_TANK`/`COOLER_FAILURE` notice on Night. | source-verified |

## Trace

A warm tank reduces cash twice: the dump share removes the portion that cannot be sold, and the
spoilage share removes part of the remainder as it sits uncollected. The share is persisted in
the sale response (`milkSpoilageShare: milkSpoilageShareApplied`).

Caveat (F18-4): the hours term is whole days since last milking, so a tank that warms for a few
hours within the same day contributes 0 spoilage from this term; only the dump share prices
that same-day break.

## Verdict: Functional
