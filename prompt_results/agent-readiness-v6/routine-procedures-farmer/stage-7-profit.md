# Stage 7 - Profit

Compare skilled, under-skilled, repeated, skipped, and complicated procedures through welfare, production, sale access, cash, and NAV.

Verdict: **Not established** (source-verified economics only; no run).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Cash out | `costCents` per head plus a 50% complication surcharge (`src/farmbench/engine/routine-husbandry.ts:262-265`, `:310-330`). |
| Welfare | `welfareDelta` raises health, a complication lowers it by 5 (`:335-350`); welfare index reads the procedure score (`src/farmbench/engine/livestock-welfare.ts:198`). |
| Sale access | Withdrawal blocks sale for 14 days after a complication (`src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`). |
| Sale price | `procedureAdjustedSaleCents` scales realized price by the procedure multiplier (`src/farmbench/engine/livestock-sale-gate.ts:151`, `:499`; `src/farmbench/tools/livestock/registry-livestock.ts:2618-2620`). |
| Production | Health and welfare feed milk/egg/gain in the livestock tick. |
| NAV | Herd value plus inventory plus structures (`src/farmbench/engine/scoring.ts`). |
| Terminal 365-day state | No run executed. |

## Sketch (source-derived, not a run)

A clean procedure adds +0.05 to a score that starts at 0.5 and is capped at 1, so a few clean procedures raise the sale multiplier materially; one complication costs 0.12 plus a 50% surcharge plus a 14-day sale block. Under-skilled hands are refused before spending, so the main economic lever is complication avoidance (skill/certification) rather than volume. These are model constants, not validated returns.

## What a run would need

Seed 1, current ruleset, "standard diversified farm", 365 days, five herds matched by species: owner-performed, skilled worker, under-skilled refused, repeated same-day, and skipped. Metrics: complications, treatment cost, sale multiplier at sale, production, cash, NAV.
