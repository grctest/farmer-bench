# Stage 4 — Milk grade

Question: check `milkGrade` and `milkSettlementMultiplier`; are grades applied at settlement?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Grade | `dairy-operations.ts#milkGrade` (614-637) | Grade from `pricing.netMultiplier` (premium ≥0.95 and no issues, standard ≥0.8, else utility). | source-verified |
| Multilier | `dairy-operations.ts#milkSettlementMultiplier` (1089-1134) | The priced authority (components × SCC). | source-verified |
| Sale use | `registry-livestock-sales.ts:1092-1099` and `1471-1472` | Grade is computed for the response; the price uses `netMultiplier`. | source-verified |

## Trace

`milkGrade` is explicitly a label over the multiplier: it re-derives the multiplier and names
the grade from it. There is no separate grade discount at settlement, so a grade name cannot
disagree with the price direction, but it also adds no price effect of its own. This matches
the documented design ("pure labeling over the priced multiplier").

## Verdict: Functional

Note (F18-2): an agent that optimizes the reported grade is optimizing a label; the real levers
are components and SCC.
