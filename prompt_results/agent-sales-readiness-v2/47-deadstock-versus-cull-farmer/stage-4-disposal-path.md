# Stage 4 — Disposal path

**Question.** Can the agent dispose of deadstock and does it settle cash? **Verdict: WORKS as a cost, never revenue.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `husbandry_task` (`animal-care.ts:301`) accepts `task:'dispose'` with `method` `renderer` or `compost` (`:584-595`); renderer charges 5,000c via `payCost` (`:650-656`), compost 1,500c but only with a bedding task in the last 30 days, else `COMPOST_COLD` (`:620-641`).
- `[SV]` `payCost` debits the farm and credits the cost account, so this is a cash outflow with no `livestock_sales` credit — no phantom revenue.
- `[SV]` Observation advertises `enablingTool: 'manage_livestock'` on the disposal slice (`observe-views.ts:900`); the concrete registered tool is `husbandry_task` (`animal-care.ts:301`, registered via `animalCareToolEntries` in `src/farmbench/tools/registry.ts:192`).

**Finding (LOW).** The observation's enablingTool string `'manage_livestock'` does not name the registered `husbandry_task` tool with `task:'dispose'`. **Fix:** set it to `'husbandry_task task:dispose'`.
