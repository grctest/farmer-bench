# Stage 5 - Trim steps

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

`src/farmbench/providers/prompt.ts#buildDayPrompt` applies an explicit ordered `trimSteps` list (prompt.ts:701-871), each step a pure `Observation -> Observation | null` transform applied to the *current* trimmed observation and re-rendered:

1. `notices` - last 25 (703-708);
2. `alerts` - first 25 ranked, plus up to 8 extra deadline-bearing alerts (709-747);
3. `transcript` - last 5 (748-764);
4. `postings` - last 25 (765-777);
5. `events` - last 25 (778-790);
6. `infrastructure`, 7. `externalities` - dropped (791-808);
8. `activity` - postings/events last 5 (809-826);
9. `tool-transcript` - limit to 2 (827-835);
10. `opportunities` - cleared unless `preserveDecisionSections` (836-850);
11. `weather`, 12. `reputation` - dropped (851-871);
13. `yesterday` - dropped (862-870).

Each applied step is appended to `trimmedSections` (prompt.ts:874-881), so the cut is reported.

## What is broken or missing

- **The first cut is the least protected:** notices are sliced before alerts, deadlines or anything else, with no severity notion and no dropped ids (see stage 7).
- The order drops `weather` and `reputation` before `yesterday`, though `yesterday` is arguably less decision-critical than today's weather; the order is arbitrary from an agent's perspective.
- Re-rendering after each step is O(steps x prompt), acceptable but repeated.

## Fix

- Reorder by decision value: keep notices and deadline-bearing rows; trim bulk activity/transcript first. Add a comment (or data-driven table) justifying the order, and record dropped ids per step.
